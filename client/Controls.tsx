import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './icons.js';
import { money, imageUrl, type CartItem, type Order } from './model.js';

export function Stepper({ item, change }: { item: CartItem; change: (n: number) => void }) {
  return <div className="stepper">
    <button aria-label={'Decrease ' + item.name} onClick={() =>
      change(Math.min(item.quantity - 1, item.stock))}><Icon name="minus" size={16} /></button>
    <span aria-live="polite">{item.quantity}</span>
    <button aria-label={'Increase ' + item.name} disabled={item.quantity >= Math.min(99, item.stock)}
      onClick={() => change(item.quantity + 1)}><Icon name="plus" size={16} /></button>
  </div>;
}

export function Drawer({ title, close, back, children, busy }: {
  title: string; close: () => void; back?: () => void; children: ReactNode; busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return <dialog ref={ref} aria-labelledby="drawer-title"
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}
    onClick={event => { if (!busy && event.target === ref.current) close(); }}>
    <div className="drawer-body">
      <div className="drawer-head">
        {back && <button className="icon" disabled={busy} aria-label="Back to cart" onClick={back}><Icon name="back" /></button>}
        <h2 id="drawer-title">{title}</h2>
        <button className="icon" aria-label="Close" disabled={busy} onClick={close}><Icon name="close" size={23} /></button>
      </div>
      {children}
    </div>
  </dialog>;
}

type Summary = Pick<Order, 'subtotalCents' | 'shippingCents' | 'totalCents'>;

export function Totals({ value }: { value: Summary }) {
  return <dl className="summary">
    <div><dt>Subtotal</dt><dd>{money(value.subtotalCents)}</dd></div>
    <div><dt>Shipping</dt><dd>{value.shippingCents ? money(value.shippingCents) : 'Free'}</dd></div>
    <div><dt>Total</dt><dd>{money(value.totalCents)}</dd></div>
  </dl>;
}

export function Receipt({ items }: { items: Pick<CartItem, 'name' | 'image' | 'priceCents' | 'quantity'>[] }) {
  return <ul className="receipt">{items.map(item =>
    <li key={item.image}>
      <img src={imageUrl(item.image)} alt="" />
      <span>{item.name} <small>× {item.quantity}</small></span>
      <strong>{money(item.quantity * item.priceCents)}</strong>
    </li>
  )}</ul>;
}
