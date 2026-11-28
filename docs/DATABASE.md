# Database

SQLite file (default `data/venora.db`, WAL mode, foreign keys on). Schema: `migrations/001_init.sql`; applied in order by `npm run migrate`, tracked in `schema_migrations`. Checkout runs in a `BEGIN IMMEDIATE` transaction so stock cannot be oversold.

Tables: users, sessions, vendors, categories, products, product_images, variants, stock_movements, cart_items, wishlist, discounts, orders, order_items, payments, returns, reviews, settings, audit_logs, jobs, login_attempts. Money is stored as integer cents.

PostgreSQL: `migrations/postgres/001_init.sql` is a mechanical translation of the schema. **It has not been executed and the application code does not use it yet.** `lib/db.ts` is the only file that talks to SQLite, but its API is synchronous, so a Postgres driver needs an async rewrite of the callers.
