export interface Product {
  id: number;
  name: string;
  category: string;
  description: string;
  image: string;
  priceCents: number;
  stock: number;
}

export type Cart = Record<number, number>;
export type CartItem = Product & { quantity: number };
export type Delivery = { name: string; address: string; city: string; postalCode: string };
export type OrderItem = Pick<CartItem, 'name' | 'image' | 'priceCents' | 'quantity'> & { productId: number };

export interface Order {
  id: number;
  createdAt: string;
  status: 'confirmed' | 'cancelled';
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (cents: number) => usd.format(cents / 100);
export const imageUrl = (image: string) => '/images/' + image + '.jpg';
export const reference = (id: number) => '#OP-' + String(id).padStart(5, '0');

export function readCart(key: string): Cart {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    const cart: Cart = {};
    for (const [id, count] of Object.entries(saved)) {
      if (/^[1-9]\d*$/.test(id) && typeof count === 'number' && Number.isInteger(count)
        && count >= 1 && count <= 99) cart[Number(id)] = count;
    }
    return cart;
  } catch {
    return {};
  }
}

export function changeQuantity(cart: Cart, product: Product, quantity: number): Cart {
  const next = { ...cart };
  if (quantity <= 0) delete next[product.id];
  else if (Number.isInteger(quantity) && quantity <= Math.min(product.stock, 99)) next[product.id] = quantity;
  return next;
}

export function cartItems(cart: Cart, products: Product[]): CartItem[] {
  return products.filter(p => cart[p.id]).map(p => ({ ...p, quantity: cart[p.id] }));
}

export function toggleSavedItem(saved: Cart, id: number): Cart {
  const next = { ...saved };
  if (next[id]) delete next[id];
  else next[id] = 1;
  return next;
}
