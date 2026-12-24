import { useEffect, useState } from 'react';
import { api } from './api.js';
import { type Order, reference } from './model.js';
import { Receipt, Totals } from './Controls.js';
import { Icon } from './icons.js';

export function Orders({ shop, refresh }: { shop: () => void; refresh: () => void }) {
  const [orders, setOrders] = useState<Order[]>();
  const [confirm, setConfirm] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function load() {
    setError('');
    api.orders().then(setOrders).catch(() => setError('Could not load orders. Please try again.'));
  }
  useEffect(load, []);

  async function cancel(id: number) {
    setBusy(true);
    setError('');
    try {
      const updated = await api.cancel(id);
      setOrders(current => current?.map(order => order.id === id ? updated : order));
      setConfirm(undefined);
      refresh();
    } catch {
      setError('Could not cancel the order. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="orders">
    <h1 className="page-title">My orders</h1>
    <p className="muted">Orders placed in this browser appear here.</p>
    {error && <p role="alert" className="error">{error} <button onClick={load}>Reload</button></p>}
    {!orders && !error && <p role="status">Loading orders…</p>}
    {orders?.length === 0 && <div className="empty">
      <Icon name="box" size={40} /><h2>No orders yet</h2>
      <button className="primary" onClick={shop}>Explore gear <Icon name="arrow" /></button>
    </div>}
    {orders?.map(order => <article className="order" key={order.id}>
      <header>
        <div><h2>{reference(order.id)}</h2><time dateTime={order.createdAt}>
          {new Date(order.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
        </time></div>
        <span className={'status ' + order.status}>{order.status}</span>
      </header>
      <Receipt items={order.items} />
      <Totals value={order} />
      {order.status === 'confirmed' && (confirm === order.id ?
        <div className="cancel">
          <span>Cancel this order?</span>
          <button className="quiet" disabled={busy} onClick={() => setConfirm(undefined)}>Keep order</button>
          <button className="danger" disabled={busy} onClick={() => cancel(order.id)}>Yes, cancel</button>
        </div> :
        <button className="quiet" disabled={busy} onClick={() => setConfirm(order.id)}>Cancel order</button>
      )}
    </article>)}
  </section>;
}
