export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function validateCheckout(body) {
  if (typeof body?.requestId !== 'string' || !uuid.test(body.requestId)) {
    throw new RequestError(400, 'A valid request ID is required.');
  }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) {
    throw new RequestError(400, 'Choose between 1 and 50 different products.');
  }
  const seen = new Set();
  const items = body.items.map(item => {
    const { productId, quantity } = item ?? {};
    if (!Number.isSafeInteger(productId) || productId < 1 || seen.has(productId)) {
      throw new RequestError(400, 'Each product must have one unique positive integer ID.');
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new RequestError(400, 'Quantity must be a whole number between 1 and 99.');
    }
    seen.add(productId);
    return { productId, quantity };
  });
  const delivery = {};
  for (const [field, limit] of Object.entries({ name: 80, address: 160, city: 80, postalCode: 16 })) {
    const value = body.delivery?.[field];
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
      throw new RequestError(400, 'Check your delivery details and try again.');
    }
    delivery[field] = value.trim();
  }
  return {
    requestId: body.requestId,
    items: items.sort((a, b) => a.productId - b.productId),
    delivery: JSON.stringify(delivery),
  };
}
