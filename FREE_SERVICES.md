# Free services and dependencies

Every dependency below is open source and free. No card is needed for any of them.

| Item | Cost | Notes / limits | Replacement |
|---|---|---|---|
| Node.js 22 + PGlite (Postgres in WASM, Apache-2.0) | Free | Local single-process database in `data/pglite`; one writer at a time | Any PostgreSQL via `DATABASE_URL` |
| Neon Postgres, Free plan (via Vercel Storage) | Free, no card required (1 GB storage, 100 CU-hours per project, as shown on the plan page when created) | Used only for the Vercel demo; databases idle-suspend and wake on the next request; limits may change | Any PostgreSQL, or local PGlite |
| Next.js, React, Tailwind CSS, Recharts, lucide-react, zod, pdfkit | Free (MIT/Apache/ISC) | none | none needed |
| @node-rs/argon2 | Free (MIT) | Argon2id password hashing, native prebuilt binaries | `bcryptjs` |
| Ollama + open models (optional) | Free | Runs on your machine; model licence applies (Qwen2.5 1.5B is Apache-2.0). Needs 2 to 4 GB RAM for small models, CPU works, GPU optional | any other local model |
| Fonts | Free | System font stack, no external font request | add self-hosted fonts |
| Payments | App is free; **gateways charge per-transaction fees** | Bundled methods: cash on delivery and manual bank transfer (no provider, no fee from this app; your bank may charge). An online gateway is optional and its charge is a transaction fee, not a platform subscription | any gateway that supports signed webhooks |
| Email | Not used | No free provider configured, so no emails are sent | any SMTP you already own |
| Maps / analytics / storage | Not used | Uploads are stored on local disk under `data/uploads` | S3-compatible self-hosted storage (MinIO) behind the same route |

## Hosting limits (read this)

- A self-hosted Node server on your own computer or VPS is the supported production route. A VPS is not free.
- **Vercel Hobby (free) is only a non-commercial demo.** Vercel's Hobby plan is restricted to non-commercial, personal use, so a real store must not run there. Serverless functions have no persistent disk: on Vercel this app runs in **demo mode** (SQLite in `/tmp`, re-seeded, data lost on restart and possibly different between serverless instances). Sign-ups, carts and orders on the demo link are not durable and no real payment or shipping happens.
- No hosted database with a permanent free tier is wired in; adding one needs an async database adapter (not done).
