// Backup. Hosted Postgres (DATABASE_URL): use `pg_dump "$DATABASE_URL" > backup.sql` (or your host's snapshots).
// Local PGlite: copies the data directory (stop the app first). Usage: npm run backup
import fs from 'node:fs'; import path from 'node:path';
if (process.env.DATABASE_URL) { console.log('DATABASE_URL is set. Run: pg_dump "$DATABASE_URL" > backup.sql'); process.exit(0); }
const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const out = path.join(process.cwd(), 'backups', new Date().toISOString().replace(/[:.]/g, '-')); fs.mkdirSync(out, { recursive: true });
for (const n of ['pglite', 'uploads']) { const p = path.join(dir, n); if (fs.existsSync(p)) fs.cpSync(p, path.join(out, n), { recursive: true }); }
console.log('backup written to', out);
