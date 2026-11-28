# Deployment

Production (supported): any machine that runs Node 22.13+ with persistent disk.

```bash
npm ci && npm run build
SEED_DEMO=0 npm run setup
ADMIN_EMAILS=you@example.com COOKIE_SECURE=1 npm run start   # put nginx or Caddy with HTTPS in front
```
Keep `data/` on persistent storage and back it up (`npm run backup`). Set bank details in Admin > Settings.

Demo on Vercel: demo mode starts automatically when `VERCEL` is set (SQLite in `/tmp`, auto seed). See FREE_SERVICES.md for the non-commercial restriction and the loss of data.
