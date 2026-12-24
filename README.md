# Outpost · Mini e-commerce checkout

Outpost is a small outdoor gear store built with React, TypeScript, Node.js and SQLite. Browse 12 products, filter by category, search, sort, save favorites, change quantities and place a guest order. Open **My orders** to see receipts or cancel a confirmed order.

## Run locally

Use **Node.js 24.13.0 or later in the 24.x line** and npm. The project uses Node's built-in SQLite driver and native TypeScript support. No database server, API keys or environment file are required.

```sh
git clone https://github.com/CHAMPLOO26/mini-checkout.git
cd mini-checkout
npm ci
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The first start builds the client, creates `data/outpost.sqlite`, and applies the schema and catalog migrations. Later starts preserve stock and orders. Press Ctrl+C to stop. Re-run `npm start` after changing client code.

| Command | Purpose |
| --- | --- |
| `npm test` | Build the client, then run all tests with Node's test runner |
| `npm run build` | Type-check the React code and bundle it into `dist/app.js` |
| `npm run serve` | Start the server using the existing build |
| `npm run migrate` | Apply pending SQL files without starting the HTTP server |

Optional settings are `PORT` (default `3000`) and `DB_PATH` (default `data/outpost.sqlite`). To try a fresh catalog without changing your existing data, use a new path. In PowerShell, run `$env:DB_PATH = "data/demo.sqlite"` before `npm start`. On macOS or Linux, run `DB_PATH=data/demo.sqlite npm start`.

## Try a checkout

1. Add a Summit Daypack and a Ridge Insulated Bottle. At the initial prices, the subtotal and total are both **$121.00**.
2. Open the cart, remove the pack and increase the bottle quantity to two. The subtotal becomes **$64.00** and the total **$71.95**.
3. Select **Checkout**. Use fictional delivery details such as Sam River, 10 Trail Road, Portland, 97205. Select **Place order**.
4. Open **My orders**, refresh the page and verify the order is still confirmed. Cancel it to return both bottles to inventory.
5. To try a stock conflict, put the last available units of a product in two separate browser profiles. Complete one checkout, then try the other. The second shopper must update the cart before another order can go through.

## Design decisions

- **Pricing.** USD amounts use integer cents. Shipping costs $7.95 below $100 and is free from $100. No tax or payment gateway is modeled. The UI uses `shared/pricing.ts` for an estimate. The server reads unit prices from SQLite and recalculates every amount. It ignores client-supplied prices and totals.
- **Inventory.** Adding to the cart does not reserve stock. A checkout runs inside `BEGIN IMMEDIATE`. Each product update requires sufficient stock and returns the current price. A failed item or database write rolls back the entire purchase. SQLite serializes writes, which fits this small single-host store.
- **Persistence.** `orders` stores the delivery details, totals and status. `order_items` keeps the purchased product name, unit price and quantity so later catalog edits do not change receipts. The migration runner records each applied SQL filename once, in lexical order.
- **Retries and cancellation.** Each checkout has a request UUID scoped to the guest. Retrying the same payload returns the original order. Reusing the ID for different items or delivery details returns a conflict. Cancellation changes `confirmed` to `cancelled` and restores inventory once in a transaction.
- **Guest scope.** The cart and favorites use local storage. A 30-day HTTP-only, same-site cookie identifies order history for that browser. Clearing the cookie removes access to previous orders. This local demo has no user accounts, real payment, shipment processing or cross-device recovery. Use fictional addresses because the database stores delivery details.

## HTTP API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/products` | Catalog with unit prices and remaining stock |
| GET | `/api/orders` | Current guest's orders, newest first |
| POST | `/api/orders` | Created order (201) or identical retry (200) |
| POST | `/api/orders/:id/cancel` | Cancelled order (200). Send an empty JSON object. |

Send `Content-Type: application/json` for writes and retain the guest cookie between requests. A sample checkout body follows.

```json
{
  "requestId": "5a4cf54e-db90-42c8-a769-39f555d08c36",
  "items": [{ "productId": 2, "quantity": 2 }],
  "delivery": {
    "name": "Sam River",
    "address": "10 Trail Road",
    "city": "Portland",
    "postalCode": "97205"
  }
}
```

Each product may appear once per checkout. Quantities must be integers between 1 and 99 and cannot exceed available stock. Invalid input returns 400. Insufficient stock or conflicting request IDs return 409. Error bodies contain an `error` message.

## Tests and project layout

- `client/` holds the React views, cart state and HTTP client. `public/` holds the page, CSS and locally bundled artwork.
- `server/` holds the HTTP handlers, validation, migration runner and order transactions. `migrations/` contains the schema and seed data.
- `tests/storefront.test.js` runs the production React bundle in jsdom against the real local HTTP API. It checks filtering, cart edits, totals, checkout, order history and cancellation.
- `tests/api.test.js` covers HTTP validation, server pricing, retries and guest isolation. `tests/orders.test.js` checks persistence, rollback, cancellation and two worker threads racing for the last unit on independent database connections.

Tests use isolated in-memory or temporary SQLite databases. They leave the store's local database untouched.

AI tools assisted with implementation and the original catalog artwork. All images are served locally.
