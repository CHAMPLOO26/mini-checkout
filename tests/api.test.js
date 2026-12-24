import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../server/http.js';
import { openDatabase } from '../server/database.js';
import { checkout } from './helpers.js';

async function start(t) {
  const db = openDatabase(':memory:');
  const app = createApp(db).listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(async () => {
    await new Promise(resolve => app.close(resolve));
    db.close();
  });
  const base = `http://127.0.0.1:${app.address().port}`;
  const response = await fetch(base + '/api/products');
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const products = await response.json();
  const post = (body, path = '/api/orders') => fetch(base + path, {
    method: 'POST', headers: { cookie, 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { base, cookie, products, post };
}

test('browse, buy, replay, view guest history and cancel through HTTP', async t => {
  const { base, cookie, products, post } = await start(t);
  assert.equal(products.length, 12);
  const body = checkout([{ productId: 7, quantity: 3, priceCents: 1 }]);
  body.totalCents = 1;
  body.shippingCents = 0;
  const res = await post(body);
  assert.equal(res.status, 201);
  const order = await res.json();
  assert.equal(order.subtotalCents, 5550);
  assert.equal(order.shippingCents, 795);
  assert.equal(order.totalCents, 6345);
  assert.equal(order.status, 'confirmed');
  assert.equal((await post(body)).status, 200);
  const mine = await fetch(base + '/api/orders', { headers: { cookie } });
  assert.deepEqual(await mine.json(), [order]);
  assert.deepEqual(await (await fetch(base + '/api/orders')).json(), []);
  const cancelled = await post({}, `/api/orders/${order.id}/cancel`);
  assert.equal((await cancelled.json()).status, 'cancelled');
});

test('invalid quantities, duplicates, empty carts and missing addresses fail', async t => {
  const { post } = await start(t);
  for (const quantity of [-1, 0, 0.2, '1', null, 100]) {
    assert.equal((await post(checkout([{ productId: 1, quantity }]))).status, 400);
  }
  const item = { productId: 1, quantity: 1 };
  for (const body of [checkout([]), checkout([item, item]), { ...checkout(), delivery: {} }, null, '{']) {
    assert.equal((await post(body)).status, 400);
  }
  assert.equal((await post(checkout([{ productId: 1, quantity: 9 }]))).status, 409);
  assert.equal((await post('x'.repeat(18000))).status, 413);
});

test('only public assets are served and writes require JSON', async t => {
  const { base, products } = await start(t);
  for (const path of ['/server/database.js', '/data/outpost.sqlite', '/.git/config', '/api/missing']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  for (const product of products) {
    const res = await fetch(base + '/images/' + product.image + '.jpg');
    assert.equal(res.headers.get('content-type'), 'image/jpeg');
    await res.arrayBuffer();
  }
  const res = await fetch(base + '/api/orders', { method: 'POST', body: '{}' });
  assert.equal(res.status, 415);
});
