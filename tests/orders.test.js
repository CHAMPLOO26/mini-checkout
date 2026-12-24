import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { openDatabase } from '../server/database.js';
import { placeOrder, catalog, history, cancelOrder } from '../server/orders.js';
import { totals } from '../shared/pricing.ts';
import { checkout, databasePath } from './helpers.js';

function memoryDb(t) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  return db;
}

test('shipping uses the exact threshold and integer cents', () => {
  assert.equal(totals([]).totalCents, 0);
  assert.equal(totals([{ priceCents: 9999, quantity: 1 }]).totalCents, 10794);
  assert.equal(totals([{ priceCents: 5000, quantity: 2 }]).totalCents, 10000);
});

test('orders and price snapshots survive restarts without re-seeding inventory', t => {
  const path = databasePath(t);
  const db = openDatabase(path);
  const body = checkout([{ productId: 1, quantity: 1 }, { productId: 2, quantity: 2 }]);
  const { order } = placeOrder(db, 'alice', body);
  assert.equal(order.items.length, 2);
  assert.equal(order.totalCents, 15300);
  db.exec("UPDATE products SET name = 'New name', price_cents = 500 WHERE id = 1");
  db.close();
  const reopened = openDatabase(path);
  assert.deepEqual(history(reopened, 'alice'), [order]);
  assert.equal(catalog(reopened)[0].stock, 7);
  assert.equal(catalog(reopened)[1].stock, 12);
  assert.equal(reopened.prepare('SELECT count(*) AS n FROM migrations').get().n, 2);
  reopened.close();
});

test('insufficient stock or an unknown product rolls back earlier reservations', t => {
  const db = memoryDb(t);
  const before = catalog(db);
  for (const productId of [2, 999]) {
    const body = checkout([{ productId: 1, quantity: 2 }, { productId, quantity: 99 }]);
    assert.throws(() => placeOrder(db, 'alice', body), { status: productId === 2 ? 409 : 400 });
    assert.deepEqual(catalog(db), before);
    assert.deepEqual(history(db, 'alice'), []);
  }
});

test('a failed order item insert rolls back the header and all inventory', t => {
  const db = memoryDb(t);
  db.exec(`CREATE TRIGGER stop_write BEFORE INSERT ON order_items BEGIN
    SELECT RAISE(ABORT, 'simulated failure'); END;`);
  assert.throws(() => placeOrder(db, 'alice', checkout()), /simulated failure/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM orders').get().n, 0);
  assert.equal(catalog(db)[0].stock, 8);
});

test('retrying checkout is idempotent and a changed request cannot reuse the same ID', t => {
  const db = memoryDb(t);
  const request = checkout();
  const first = placeOrder(db, 'a', request);
  const retry = placeOrder(db, 'a', request);
  assert.equal(retry.replay, true);
  assert.deepEqual(first.order, retry.order);
  request.items[0].quantity = 2;
  assert.throws(() => placeOrder(db, 'a', request), { status: 409 });
  assert.equal(catalog(db)[0].stock, 7);
  assert.equal(history(db, 'a').length, 1);
});

test('only the same guest may cancel and stock is restored once', t => {
  const db = memoryDb(t);
  const { order } = placeOrder(db, 'a', checkout());
  assert.throws(() => cancelOrder(db, 'b', order.id), { status: 404 });
  assert.equal(cancelOrder(db, 'a', order.id).status, 'cancelled');
  cancelOrder(db, 'a', order.id);
  assert.equal(history(db, 'a')[0].status, 'cancelled');
  assert.equal(catalog(db)[0].stock, 8);
});

test('two independent connections compete for one item and only one commits', { timeout: 15000 }, async t => {
  const path = databasePath(t);
  const db = openDatabase(path);
  db.exec('UPDATE products SET stock = 1 WHERE id = 1');
  const workers = ['a', 'b'].map(guest => new Worker(new URL('./purchase-worker.js', import.meta.url),
    { workerData: { path, guest, body: checkout() } }));
  try {
    await Promise.all(workers.map(worker => once(worker, 'message')));
    const results = workers.map(worker => once(worker, 'message'));
    for (const worker of workers) worker.postMessage('buy');
    assert.deepEqual((await Promise.all(results)).flat().sort(), [201, 409]);
    assert.equal(catalog(db)[0].stock, 0);
    assert.equal(db.prepare('SELECT count(*) AS n FROM orders').get().n, 1);
    assert.equal(db.prepare('SELECT sum(quantity) AS n FROM order_items').get().n, 1);
  } finally {
    await Promise.all(workers.map(worker => worker.terminate()));
    db.close();
  }
});
