import type { CartItem, Delivery, Order, Product } from './model.js';

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error, res.status);
  return data;
}

export const api = {
  products: () => request<Product[]>('/api/products'),
  orders: () => request<Order[]>('/api/orders'),
  cancel: (id: number) => request<Order>(`/api/orders/${id}/cancel`, {}),
  place: (requestId: string, lines: CartItem[], delivery: Delivery) =>
    request<Order>('/api/orders', {
      requestId, delivery,
      items: lines.map(({ id, quantity }) => ({ productId: id, quantity })),
    }),
};
