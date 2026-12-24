import { transaction } from './database.js';
import { RequestError, validateCheckout } from './validation.js';
import { totals } from '../shared/pricing.ts';

export function catalog(db) {
  return db.prepare(`
    SELECT id, name, category, description, image, price_cents AS priceCents, stock
    FROM products ORDER BY id
  `).all();
}

function readOrders(db, guest, id = null) {
  const rows = db.prepare(`
    SELECT o.id, o.status, o.created_at AS createdAt, o.subtotal_cents AS subtotalCents,
           o.shipping_cents AS shippingCents, o.total_cents AS totalCents,
           i.product_id AS productId, i.product_name AS name, i.price_cents AS priceCents,
           i.quantity, p.image
    FROM orders o
    JOIN order_items i ON i.order_id = o.id
    JOIN products p ON p.id = i.product_id
    WHERE o.guest = ? AND (? IS NULL OR o.id = ?)
    ORDER BY o.id DESC, i.product_id
  `).all(guest, id, id);

  const orders = new Map();
  for (const { productId, name, priceCents, quantity, image, ...order } of rows) {
    if (!orders.has(order.id)) orders.set(order.id, { ...order, items: [] });
    orders.get(order.id).items.push({ productId, name, priceCents, quantity, image });
  }
  return [...orders.values()];
}

export function history(db, guest) {
  return readOrders(db, guest);
}

export function placeOrder(db, guest, body) {
  const { items, delivery, requestId } = validateCheckout(body);
  return transaction(db, () => {
    const previous = db.prepare('SELECT id, delivery FROM orders WHERE guest = ? AND request_id = ?')
      .get(guest, requestId);
    if (previous) {
      const [order] = readOrders(db, guest, previous.id);
      const sameItems = items.length === order.items.length && items.every((item, index) =>
        item.productId === order.items[index].productId && item.quantity === order.items[index].quantity
      );
      if (!sameItems || delivery !== previous.delivery) {
        throw new RequestError(409, 'This request ID has already been used for another checkout.');
      }
      return { order, replay: true };
    }

    const reserve = db.prepare(`
      UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?
      RETURNING id AS productId, name, price_cents AS priceCents
    `);
    const lines = items.map(({ productId, quantity }) => {
      const product = reserve.get(quantity, productId, quantity);
      if (!product) {
        const details = db.prepare('SELECT name, stock FROM products WHERE id = ?').get(productId);
        if (!details) throw new RequestError(400, 'This product does not exist.');
        throw new RequestError(409, `${details.name} has ${details.stock} left. Update your cart to continue.`);
      }
      return { ...product, quantity };
    });

    const { subtotalCents, shippingCents, totalCents } = totals(lines);
    const { lastInsertRowid: id } = db.prepare(`
      INSERT INTO orders (guest, request_id, delivery, subtotal_cents, shipping_cents, total_cents)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(guest, requestId, delivery, subtotalCents, shippingCents, totalCents);
    const addLine = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, price_cents, quantity)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const line of lines) {
      addLine.run(id, line.productId, line.name, line.priceCents, line.quantity);
    }
    return { order: readOrders(db, guest, id)[0], replay: false };
  });
}

export function cancelOrder(db, guest, id) {
  return transaction(db, () => {
    const [order] = readOrders(db, guest, id);
    if (!order) throw new RequestError(404, 'Order not found.');
    if (order.status === 'cancelled') return order;
    db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(id);
    const restock = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    for (const { quantity, productId } of order.items) restock.run(quantity, productId);
    return { ...order, status: 'cancelled' };
  });
}
