# Deployment

Production (supported): any machine that runs Node 22.13+ with persistent disk.

```bash
npm ci && npm run build
SEED_DEMO=0 npm run setup
ADMIN_EMAILS=you@example.com COOKIE_SECURE=1 npm run start   # put nginx or Caddy with HTTPS in front
```
Keep `data/` on persistent storage and back it up (`npm run backup`). Set bank details in Admin > Settings.

Demo on Vercel: demo data (fake products and demo accounts) is seeded automatically when `VERCEL` is set (disable with `DEMO_MODE=0`). The database is a Neon Postgres connected through Vercel Storage (`DATABASE_URL`), so registered users, sessions, carts and orders persist. Set `ADMIN_EMAILS` in project env. See FREE_SERVICES.md for the non-commercial restriction and the loss of data.
