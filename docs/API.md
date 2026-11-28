# API

JSON over HTTP, same origin. Auth: HTTP-only session cookie `venora_session` (SameSite=Lax; Secure over HTTPS). Cross-origin writes are rejected. Errors: `{ "error": "..." }`.

| Method & path | Role | Body / query |
|---|---|---|
| POST /api/auth/register | public | email, name, password (8+, letters+digits), locale. Emails in ADMIN_EMAILS become admin |
| POST /api/auth/login | public | email, password. 8 failures per 15 min per email+IP are throttled |
| POST /api/auth/logout, GET /api/me, PATCH /api/me | user | locale, audiences[], colors[] |
| GET /api/search?q= | public | rule-based natural language search (EN/AR) |
| GET /api/assistant?kind=status, outfit&product=, recommend | public | AI status, colour-matched outfit, recommendations |
| POST /api/assistant | public | message, mode chat or describe. 503 if no local model |
| GET/POST/PATCH /api/cart | user | variantId, qty (PATCH sets qty, 0 removes). GET ?code= quotes |
| POST /api/wishlist | user | productId (toggles) |
| POST /api/checkout | user | name, phone, address, city, country, method cod or bank_transfer, code |
| GET /api/orders, POST /api/orders/:id | user/admin | action: cancel, reference (+reference), confirm (vendor/admin), verify-payment, reject-payment, mark-cod-paid (admin) |
| GET /api/invoice/:id | owner/admin | PDF |
| POST /api/returns, PATCH /api/returns | user / vendor,admin | orderItemId, kind, reason / id, status approved, rejected, received, refunded (refunded = admin only) |
| POST /api/reviews | buyer | productId, rating, body (delivered order required) |
| POST /api/vendor/register | user | storeName, description, phone, verification |
| GET/POST/PATCH /api/vendor/products | vendor | product with variants and images; PATCH sets variant stock |
| POST /api/vendor/items | vendor/admin | itemId, status shipped (+trackingNumber, carrier) or delivered |
| POST /api/vendor/upload | vendor/admin | multipart `file`, JPEG/PNG/WebP, 3 MB, magic bytes checked |
| PATCH /api/admin/users, vendors, products; POST/PATCH discounts; POST categories; GET/PUT settings | admin | see route files |
| POST /api/webhooks/payment | gateway | needs GATEWAY_WEBHOOK_SECRET; header `x-signature` = hex HMAC-SHA256 of raw body; JSON {order, ref, status:"paid"} |
| GET /api/health | public | |
