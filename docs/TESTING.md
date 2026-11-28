# Testing

`npm test` (13 tests, node:test): Argon2id hashing, sessions, stock limits, checkout totals with discount and commission, no overselling, cancel restock, bank transfer never auto-paid, vendor isolation, return state machine, discount validation, revenue only from paid orders, Arabic/English search parsing, colour rules, webhook signature.
`npm run audit:free` scans for paid services and lists external origins.
Manual smoke test run before release against `next start`: login, cart, checkout (bank transfer), invoice PDF, all admin pages, role guards (customer blocked from admin and vendor pages), admin registration via ADMIN_EMAILS, AI unavailable path.
