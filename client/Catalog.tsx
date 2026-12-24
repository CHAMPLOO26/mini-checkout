import { useState } from 'react';
import { Icon, type IconName } from './icons.js';
import { type Product, type Cart, money, imageUrl } from './model.js';
import { Stepper } from './Controls.js';

const categories: Record<string, IconName> = {
  'All gear': 'grid', Packs: 'pack', Camping: 'tent', Drinkware: 'bottle',
  Footwear: 'boot', Accessories: 'compass',
};

const sorts = {
  Featured: (a: Product, b: Product) => a.id - b.id,
  'Price: low to high': (a: Product, b: Product) => a.priceCents - b.priceCents,
  'Price: high to low': (a: Product, b: Product) => b.priceCents - a.priceCents,
  'Name: A to Z': (a: Product, b: Product) => a.name.localeCompare(b.name),
};

type CatalogProps = {
  products: Product[];
  savedOnly: boolean;
  query: string;
  clearQuery: () => void;
  cart: Cart;
  saved: Cart;
  toggleSaved: (product: Product) => void;
  setQuantity: (product: Product, quantity: number) => void;
  showDetails: (product: Product) => void;
  shop: () => void;
};

export function Catalog(props: CatalogProps) {
  const { products, savedOnly, query, cart, saved, setQuantity, toggleSaved, showDetails } = props;
  const [category, setCategory] = useState('All gear');
  const [sort, setSort] = useState<keyof typeof sorts>('Featured');
  const search = query.trim().toLowerCase();
  const pool = savedOnly ? products.filter(p => saved[p.id]) : products;
  const visible = pool.filter(p => (category === 'All gear' || category === p.category)
    && (p.name + ' ' + p.category + ' ' + p.description).toLowerCase().includes(search))
    .sort(sorts[sort]);

  if (savedOnly && !pool.length) {
    return <section className="empty">
      <Icon name="heart" size={40} /><h1>No saved gear yet</h1>
      <p>Tap the heart on a product to find it here later.</p>
      <button className="primary" onClick={props.shop}>Explore gear <Icon name="arrow" /></button>
    </section>;
  }

  return <>
    {savedOnly ? <h1 className="page-title">Saved gear</h1> :
      <section className="banner">
        <h1>Gear for the wild<span>.</span></h1>
        <p>Outdoor essentials for your next adventure.</p>
      </section>}
    <div className="toolbar">
      <div className="filters" role="group" aria-label="Product categories">
        {Object.entries(categories).map(([label, icon]) =>
          <button key={label} aria-pressed={category === label} onClick={() => setCategory(label)}>
            <Icon name={icon} size={17} />{label}
          </button>
        )}
      </div>
      <label className="sort">
        <Icon name="sort" size={17} /><span>{sort}</span><Icon name="down" size={16} />
        <select aria-label="Sort by" value={sort} onChange={e => setSort(e.target.value as keyof typeof sorts)}>
          {Object.keys(sorts).map(label => <option key={label}>{label}</option>)}
        </select>
      </label>
    </div>
    {visible.length ? <section aria-label="Products" className="products">
      {visible.map(product => {
        const count = cart[product.id] || 0;
        const liked = Boolean(saved[product.id]);
        return <article className="product" key={product.id}>
          <div className="photo">
            <button className="picture" aria-label={'View ' + product.name} onClick={() => showDetails(product)}>
              <img src={imageUrl(product.image)} alt={product.name} />
            </button>
            {product.stock <= 3 && <span className="badge">
              {product.stock ? 'Only ' + product.stock + ' left' : 'Sold out'}
            </span>}
            <button className="save" aria-pressed={liked} aria-label={'Save ' + product.name}
              onClick={() => toggleSaved(product)}>
              <Icon name="heart" size={18} filled={liked} />
            </button>
          </div>
          <div className="product-info">
            <span className="category">{product.category}</span>
            <h2><button onClick={() => showDetails(product)}>{product.name}</button></h2>
            <div className="price-row">
              <strong>{money(product.priceCents)}</strong>
              {count ? <Stepper item={{ ...product, quantity: count }}
                change={n => setQuantity(product, n)} /> :
                <button className="add" aria-label={'Add ' + product.name + ' to cart'}
                  disabled={!product.stock} onClick={() => setQuantity(product, 1)}>
                  <Icon name="plus" size={17} /> Add
                </button>}
            </div>
          </div>
        </article>;
      })}
    </section> : <section className="empty">
      <Icon name="search" size={36} /><h2>No gear found</h2>
      <p>Try another search or choose a different category.</p>
      <button className="primary" onClick={() => { setCategory('All gear'); props.clearQuery(); }}>
        Clear filters
      </button>
    </section>}
  </>;
}
