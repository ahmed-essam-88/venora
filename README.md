# VENORA

Premium multi-vendor fashion marketplace. Next.js 15 + React 19 + TypeScript + Tailwind CSS, self-hosted auth, PostgreSQL (hosted Neon free tier via `DATABASE_URL`, or PGlite = Postgres in WASM for local use, no install). Arabic and English with RTL. **No paid service is required to run it.**

## What works (tested, see `npm test` and `docs/TESTING.md`)

- Customers: browse, filter (audience, category, brand, colour, size, price, sale, in stock), search, sort, product pages with variants (size/colour/stock per variant, SKU), wishlist, cart, discount codes, checkout, order tracking, reviews (only after a delivered order), return and exchange requests, PDF invoices, personalised recommendations.
- Vendors: apply with verification info, admin verifies, publish products (admin approves), upload photos, manage per-variant stock, confirm / ship / deliver orders (real tracking number required), handle returns, sales analytics, commission.
- Admin: users and roles, vendor verification, product moderation, categories, orders, payment verification, returns and refund records, discounts, commission (global and per vendor), settings, analytics, audit log.
- Payments: **cash on delivery** and **manual bank transfer** (customer submits a reference, admin verifies). A signed webhook endpoint exists for an online gateway you choose to connect. Nothing is ever marked paid without admin verification or a verified webhook signature.
- AI-style features, honestly labelled: natural-language product search and outfit colour matching are rule-based (no model). Chat replies and product-description drafting use a **local Ollama model** only if you run one; otherwise the app says it is unavailable and never fakes an answer.

## What does not exist (and is not pretended)

- No built-in online card gateway (needs a merchant account that you open; fees are charged by the gateway). Adapter and webhook are included.
- No real carrier integration: tracking numbers are typed in by the seller.
- Demo catalogue images are generated illustrations, not photographs.
- Email notifications are not sent (no free email provider is configured). Status is visible in the app.
- Database: PostgreSQL only. With `DATABASE_URL` set it uses that server (live demo: Neon free plan, no card). Without it, local runs use PGlite stored in `data/pglite`. See `docs/DATABASE.md`.

## Quick start

```bash
node -v        # 22.13 or newer
npm install
cp .env.example .env.local     # set ADMIN_EMAILS
npm run setup                  # migrate + demo seed
npm run dev                    # http://localhost:3000
```

Register with an email listed in `ADMIN_EMAILS` to become administrator. Demo accounts (local seed only): `customer@venora.demo`, `vendor1@venora.demo` (password `Demo12345`). Set `SEED_DEMO=0` for an empty catalogue.

More: `LOCAL_SETUP.md`, `FREE_SERVICES.md`, `docs/API.md`, `docs/DATABASE.md`, `docs/AI.md`, `docs/DEPLOYMENT.md`, `docs/OPERATIONS.md`, `docs/TESTING.md`.
License: MIT.
