# Run VENORA locally with no paid service

1. Install Node.js 22.13+ (https://nodejs.org, free).
2. `npm install`
3. `cp .env.example .env.local` and set `ADMIN_EMAILS=you@example.com`.
4. `npm run setup` creates the local Postgres (PGlite) in `data/pglite`, applies `migrations/*.sql`, seeds categories, settings, discount codes and (unless `SEED_DEMO=0`) demo vendors/products.
5. `npm run dev` (development) or `npm run build && npm run start` (production).
6. Register an account with your admin email. Open **Admin > Settings** and enter your business name, address, currency and bank transfer instructions. All customer payments go to the bank account you enter there: the app never receives money itself.
7. Optional local AI: install Ollama (free, https://ollama.com), run `ollama pull qwen2.5:1.5b`, keep it running. See `docs/AI.md`.
8. `npm test` runs the 13 automated tests. `npm run audit:free` scans the code for paid services.

Run behind HTTPS in production and set `COOKIE_SECURE=1`. Back up with `npm run backup`.
