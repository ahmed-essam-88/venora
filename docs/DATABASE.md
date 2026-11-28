# Database

PostgreSQL only. `DATABASE_URL` set: that server via `pg` (pool of 3, TLS). Not set: PGlite in `data/pglite` (`PGLITE_MEMORY=1` for in-memory, used by tests). Schema: `migrations/001_init.sql`, applied in order by `npm run migrate` (also on first request), tracked in `schema_migrations`. First-request setup runs under a Postgres advisory lock so parallel serverless instances do not race. All db helpers in `lib/db.ts` are async; `tx()` shares one connection through AsyncLocalStorage. Money is integer cents.

Tables: users, sessions, vendors, categories, products, product_images, variants, stock_movements, cart_items, wishlist, discounts, orders, order_items, payments, returns, reviews, settings, audit_logs, jobs, login_attempts. Money is stored as integer cents.

