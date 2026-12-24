import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function databasePath(t) {
  const folder = mkdtempSync(join(tmpdir(), 'outpost-test-'));
  t.after(() => rmSync(folder, { recursive: true, force: true, maxRetries: 3 }));
  return join(folder, 'test.sqlite');
}

export function checkout(items = [{ productId: 1, quantity: 1 }]) {
  return {
    requestId: randomUUID(),
    delivery: { name: 'Sam River', address: '10 Trail Road', city: 'Portland', postalCode: '97205' },
    items,
  };
}
