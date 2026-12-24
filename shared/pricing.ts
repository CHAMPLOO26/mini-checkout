export const FREE_SHIPPING_CENTS = 10000;
const SHIPPING_CENTS = 795;

export function totals(items: readonly { priceCents: number; quantity: number }[]) {
  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const shippingCents = subtotalCents > 0 && subtotalCents < FREE_SHIPPING_CENTS
    ? SHIPPING_CENTS : 0;
  return { subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents };
}
