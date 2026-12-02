# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node/Express POS, Khata credit ledger, and GST invoicing app. `server.js` serves the browser assets, mounts `/api` routers, and exposes the printable invoice route. `routes/` contains products, orders, customers, and reports handlers. `lib/` contains pricing, tax, coupons, inventory, orders, ledger, invoices, reports, dates, and JSON storage helpers. Keep HTTP handling in routers and reusable business rules in library modules.

`public/index.html`, `public/js/app.js`, and `public/css/style.css` provide the browser UI. `config.js` holds shop details and business settings; `data/db.json` stores application records. See `docs/architecture.svg` for the module map. There is no test directory yet.

## Build, Test, and Development Commands

- `npm install`: installs dependencies declared in `package.json`; no lockfile is currently present.
- `npm start`: runs `node server.js`, using port 3000 unless `PORT` is set.
- `npm test`: currently prints “Error: no test specified” and exits unsuccessfully; it does not run tests.

There is no build step, formatter, or lint script. Do not install dependencies or start the server during a read-only task.

## Coding Style & Naming Conventions

Follow the existing JavaScript style: two-space indentation, semicolons, single-quoted strings, CommonJS `require`/`exports`, and camelCase function and variable names. Existing modules use `var` and function expressions. Keep filenames lowercase and descriptive, such as `pricing.js`; avoid unrelated style rewrites.

## Testing Guidelines

No testing framework, coverage threshold, or test naming convention is configured. When introducing a suite, document its runner and use a consistent pattern such as `test/*.test.js`. Report actual checks performed and distinguish them from untested behavior.

Prioritize mixed GST slabs, coupon minimums and caps, rounding, stock limits, cancellations, and Khata settlements. Compare checkout totals with printable invoices: `lib/pricing.js` and `lib/invoice.js` currently calculate them separately.

## Commit & Pull Request Guidelines

History uses short, lowercase descriptive subjects, such as `support hsn gst slabs and coupon maxDiscount caps`; no formal prefix convention is evident. Keep commits focused. PR descriptions should explain the behavior changed, link any relevant ticket, state verification and limitations, and include screenshots for UI or invoice changes.

## Data & Configuration Safety

Order and settlement operations rewrite `data/db.json`. Use disposable data for manual checks and avoid committing incidental record changes. Do not add secrets to `config.js`; its hardcoded admin key requires particular care. Preserve existing user changes and keep edits within the requested scope.
