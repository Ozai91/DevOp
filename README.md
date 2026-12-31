# Comic Central

A responsive comic storefront with a React and TypeScript frontend, a Node.js API, and persistent SQLite storage.

## Getting started

Use Node.js 22.13 or newer. Node.js 24 is recommended.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The development server runs the store API alongside the storefront.

To run the built application:

```sh
npm run build
npm start
```

The standalone server listens on port 3000 by default. Set `PORT` to change it. Set `COMIC_DATA_DIR` to choose the persistent data directory. The default is `~/.comic-central`.

## Store operations

The database is created on first use. The initial catalog is imported from `src/data/catalog.json` with 25 copies per title. Existing inventory and prices are preserved on subsequent starts. Earlier JSON lines submissions in the data directory are imported once. The original files remain available.

Use the store command to manage the catalog and process submissions.

```sh
npm run store -- inventory
npm run store -- stock 1 40
npm run store -- price 1 5.49
npm run store -- add-comic new-comic.json
npm run store -- edit-comic 1 updated-comic.json
npm run store -- archive 1
npm run store -- restore 1
npm run store -- orders
npm run store -- orders ORDER_REFERENCE
npm run store -- order-status ORDER_REFERENCE processing
npm run store -- order-status ORDER_REFERENCE shipped
npm run store -- messages
npm run store -- message-read 1
npm run store -- subscribers
npm run store -- unsubscribe reader@example.com
```

A comic JSON file contains `title`, `publisher`, `author`, `issue`, `description`, and `image`. New comics also require `price` in dollars and `stock` as a whole number. Editing details leaves price and stock unchanged.

Orders begin as pending. An operator can move them to processing or cancelled. Processing orders can be shipped or cancelled. Cancellation restores reserved stock. Order references and totals are retained in the database.

## Checkout

Checkout records shipping details and reserves inventory. The server calculates prices and totals using integer cents. A retry of the same checkout attempt returns the original order. Shipping is $5.99 below $50 and free from $50. Estimated tax is 8%. The shared calculation lives in `src/data/pricing.mjs`.

Payment, fulfillment, and newsletter delivery are handled manually. Online payment collection and outgoing email require provider accounts and store configuration. The storefront does not collect card details.

## Verification

```sh
npm run typecheck
npm test
npm run smoke
```

The smoke check builds the application and starts a temporary server with a separate temporary database. It checks a direct storefront route, catalog access, order retries, inventory, contact submissions, and subscriptions.

## Project structure

- `src/pages/` contains the storefront pages.
- `src/contexts/` contains catalog, cart, and theme state.
- `src/data/` contains the initial catalog and shared pricing calculations.
- `server/database.mjs` manages persistence and order transactions.
- `server/store.mjs` provides the application API.
- `server/main.mjs` serves the built application.
- `server/cli.mjs` provides store operations.
