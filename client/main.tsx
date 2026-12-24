import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api.js';
import { type Product, type Order, type Delivery, readCart, cartItems, changeQuantity, imageUrl, money, toggleSavedItem } from './model.js';
import { Catalog } from './Catalog.js';
import { Drawer } from './Controls.js';
import { CartView, Checkout, Confirmation } from './Cart.js';
import { Orders } from './Orders.js';
import { Icon } from './icons.js';

type Page = 'Shop' | 'Saved' | 'My orders';
type Panel = 'Your cart' | 'Checkout' | 'Product details' | 'Order received';

function useStoredCart(key: string) {
  const [value, setValue] = useState(() => readCart(key));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep in-memory shopping available when browser storage is disabled.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function App() {
  const [page, setPage] = useState<Page>('Shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [panel, setPanel] = useState<Panel>();
  const [selected, setSelected] = useState<Product>();
  const [placed, setPlaced] = useState<Order>();
  const [query, setQuery] = useState('');
  const [cart, setCart] = useStoredCart('outpost.cart');
  const [saved, setSaved] = useStoredCart('outpost.saved');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shopKey, setShopKey] = useState(0);
  const pending = useRef<{ id: string; payload: string }>();
  const lines = cartItems(cart, products);
  const count = lines.reduce((n, line) => n + line.quantity, 0);

  async function refresh() {
    try {
      setProducts(await api.products());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }
  useEffect(() => { void refresh(); }, []);

  function navigate(next: Page) {
    setPanel(undefined);
    setPage(next);
    setQuery('');
    setError('');
    setShopKey(key => key + 1);
    window.scrollTo(0, 0);
    void refresh();
  }
  const shop = () => navigate('Shop');
  const close = () => { setPanel(undefined); setError(''); };
  function setQuantity(product: Product, n: number) {
    setCart(current => changeQuantity(current, product, n));
    setError('');
  }

  async function place(delivery: Delivery) {
    if (busy || !lines.length) return;
    setBusy(true);
    setError('');
    try {
      // A network retry of the same checkout must reuse its original request ID.
      const payload = JSON.stringify([lines.map(p => [p.id, p.quantity]), delivery]);
      if (pending.current?.payload !== payload) pending.current = { payload, id: crypto.randomUUID() };
      const order = await api.place(pending.current.id, lines, delivery);
      pending.current = undefined;
      setPlaced(order);
      setCart({});
      setPanel('Order received');
      void refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Connection lost. Retry to confirm your order.');
      if (err instanceof ApiError && err.status === 409) {
        await refresh();
        setPanel('Your cart');
      }
    } finally {
      setBusy(false);
    }
  }

  return <>
    <header className="site-header">
      <div className="wrap nav">
        <button className="brand" onClick={shop} aria-label="Outpost home">
          <img src="/mark.svg" alt="" />Outpost
        </button>
        <nav aria-label="Store">
          {(['Shop', 'Saved', 'My orders'] as const).map(label =>
            <button key={label} aria-current={page === label ? 'page' : undefined}
              onClick={() => navigate(label)}>{label}</button>)}
        </nav>
        <label className="search">
          <Icon name="search" size={19} />
          <input type="search" placeholder="Search gear..." aria-label="Search gear" value={query}
            onChange={e => { if (page === 'My orders') setPage('Shop'); setQuery(e.target.value); }} />
        </label>
        <button className="cart-button" onClick={() => { setPanel('Your cart'); void refresh(); }}>
          <Icon name="bag" size={19} /> Cart <span aria-live="polite">{count}</span>
        </button>
      </div>
    </header>
    <main className="wrap">
      {loadError && <p role="alert" className="error">Could not refresh products. <button onClick={refresh}>Retry</button></p>}
      {page === 'My orders' ? <Orders shop={shop} refresh={refresh} /> :
        products.length ? <Catalog key={shopKey} {...{ products, cart, saved, query, setQuantity, shop }}
          savedOnly={page === 'Saved'} clearQuery={() => setQuery('')}
          toggleSaved={p => setSaved(current => toggleSavedItem(current, p.id))}
          showDetails={product => { setSelected(product); setPanel('Product details'); }} /> :
          !loadError && <p className="empty" role="status">Loading gear…</p>}
    </main>
    {panel && <Drawer key={panel} title={panel} close={close} busy={busy}
      back={panel === 'Checkout' ? () => { setError(''); setPanel('Your cart'); } : undefined}>
      {error && <p role="alert" className="error">{error}</p>}
      {panel === 'Product details' && selected && <>
        <div className="scroll-area details">
          <div className="photo"><img src={imageUrl(selected.image)} alt={selected.name} /></div>
          <span className="category">{selected.category}</span>
          <h3>{selected.name}</h3>
          <strong>{money(selected.priceCents)}</strong>
          <p>{selected.description}</p>
          <span>{selected.stock ? selected.stock + ' in stock' : 'Sold out'}</span>
        </div>
        <div className="drawer-foot">
          <button className="primary wide" disabled={!selected.stock} onClick={() => {
            setQuantity(selected, (cart[selected.id] || 0) + 1);
            setPanel('Your cart');
          }}><Icon name="bag" />{cart[selected.id] >= selected.stock ? 'View cart' : 'Add to cart'}</button>
        </div>
      </>}
      {panel === 'Your cart' && <CartView lines={lines} close={close} change={setQuantity}
        checkout={() => { setError(''); setPanel('Checkout'); }} />}
      {panel === 'Checkout' && <Checkout lines={lines} busy={busy} place={place} />}
      {panel === 'Order received' && placed && <Confirmation order={placed} close={close}
        orders={() => navigate('My orders')} />}
    </Drawer>}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
