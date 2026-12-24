import { type CartItem, type Delivery, type Order, type Product, money, imageUrl, reference } from './model.js';
import { FREE_SHIPPING_CENTS, totals } from '../shared/pricing.js';
import { Icon } from './icons.js';
import { Receipt, Stepper, Totals } from './Controls.js';

export function CartView({ lines, change, checkout, close }: {
  lines: CartItem[]; change: (p: Product, n: number) => void; checkout: () => void; close: () => void;
}) {
  if (!lines.length) return <section className="empty">
    <Icon name="bag" size={38} /><h3>Your cart is empty</h3>
    <p>Add some gear to start your order.</p>
    <button className="primary" onClick={close}>Continue shopping</button>
  </section>;

  const amount = totals(lines);
  const invalid = lines.some(item => item.quantity > item.stock);
  return <>
    <section className="scroll-area">
      <div className="shipping"><Icon name="truck" />
        {amount.shippingCents ? 'Add ' + money(FREE_SHIPPING_CENTS - amount.subtotalCents) + ' for free shipping'
          : 'Your order qualifies for free shipping'}
      </div>
      {lines.map(item => <div className="cart-line" key={item.id}>
        <img src={imageUrl(item.image)} alt="" />
        <div>
          <strong>{item.name}</strong>
          <p>{money(item.priceCents)} each</p>
          <Stepper item={item} change={n => change(item, n)} />
          {item.quantity >= item.stock && <p className="limit">{item.stock} available</p>}
        </div>
        <div className="line-total"><strong>{money(item.quantity * item.priceCents)}</strong>
          <button aria-label={'Remove ' + item.name} className="icon" onClick={() => change(item, 0)}>
            <Icon name="trash" size={18} />
          </button>
        </div>
      </div>)}
      {invalid && <p className="error" role="alert">Reduce the quantity or remove unavailable items.</p>}
    </section>
    <div className="drawer-foot">
      <Totals value={amount} />
      <button className="primary wide" disabled={invalid} onClick={checkout}>Checkout <Icon name="arrow" /></button>
      <button className="quiet wide" onClick={close}>Continue shopping</button>
    </div>
  </>;
}

export function Checkout({ lines, place, busy }: {
  lines: CartItem[]; place: (details: Delivery) => void; busy: boolean;
}) {
  return <form className="checkout" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    place({ name: text('name'), address: text('address'), city: text('city'), postalCode: text('postalCode') });
  }}>
    <section className="scroll-area">
      <h3>Delivery details</h3>
      <p className="muted">Demo checkout. Use sample details. No payment will be taken.</p>
      <fieldset disabled={busy}>
        <label>Full name<input required name="name" autoComplete="name" maxLength={80} pattern=".*\S.*" /></label>
        <label>Street address<input required name="address" autoComplete="street-address" maxLength={160} pattern=".*\S.*" /></label>
        <div className="fields">
          <label>City<input required name="city" autoComplete="address-level2" maxLength={80} pattern=".*\S.*" /></label>
          <label>Postal code<input required name="postalCode" autoComplete="postal-code" maxLength={16} pattern=".*\S.*" /></label>
        </div>
      </fieldset>
      <h3>Order summary</h3>
      <Receipt items={lines} />
    </section>
    <div className="drawer-foot">
      <Totals value={totals(lines)} />
      <button className="primary wide" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
    </div>
  </form>;
}

export function Confirmation({ order, close, orders }: { order: Order; close: () => void; orders: () => void }) {
  return <>
    <section className="scroll-area">
      <div className="success">
        <span><Icon name="check" size={32} /></span>
        <h3>Order confirmed</h3>
        <p>Thanks for your order! Your reference is <strong>{reference(order.id)}</strong>.</p>
      </div>
      <Receipt items={order.items} />
      <Totals value={order} />
    </section>
    <div className="drawer-foot">
      <button className="primary wide" onClick={orders}>View my orders <Icon name="arrow" /></button>
      <button className="quiet wide" onClick={close}>Continue shopping</button>
    </div>
  </>;
}
