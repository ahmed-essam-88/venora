// PostgreSQL only. Production: DATABASE_URL (any Postgres, e.g. Neon free tier) via `pg`.
// Local/dev without DATABASE_URL: PGlite (real Postgres compiled to WASM, free, stored in ./data/pglite).
import path from 'node:path';
import fs from 'node:fs';
import { AsyncLocalStorage } from 'node:async_hooks';

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const g = globalThis as any;
const als: AsyncLocalStorage<{ q: (sql: string, p: any[]) => Promise<any> }> = g.__venoraAls || (g.__venoraAls = new AsyncLocalStorage());

// Tables without an "id" column (so INSERT must not add RETURNING id).
const NO_ID = new Set(['sessions', 'cart_items', 'wishlist', 'settings', 'login_attempts', 'schema_migrations']);

export const usingPglite = () => !process.env.DATABASE_URL;

async function pool(): Promise<any> {
  if (g.__venoraDb) return g.__venoraDb;
  g.__venoraDb = (async () => {
    if (process.env.DATABASE_URL) {
      const pg: any = await import('pg');
      const Pool = pg.default?.Pool || pg.Pool;
      (pg.default?.types || pg.types).setTypeParser(20, (v: string) => Number(v)); // BIGINT/BIGSERIAL -> number
      const p = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10000, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? undefined : { rejectUnauthorized: false } });
      return { kind: 'pg', p };
    }
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.PGLITE_DIR || (process.env.PGLITE_MEMORY === '1' ? undefined : path.join(DATA_DIR, 'pglite'));
    if (dir) fs.mkdirSync(path.dirname(dir), { recursive: true });
    const d = new PGlite(dir, { parsers: { 20: (v: string) => Number(v) } });
    await d.waitReady;
    return { kind: 'lite', d, chain: Promise.resolve() };
  })();
  return g.__venoraDb;
}
export async function closeDb() {
  if (!g.__venoraDb) return;
  const h = await g.__venoraDb; g.__venoraDb = null;
  if (h.kind === 'pg') await h.p.end(); else await h.d.close();
}

async function liteQ(d: any, sql: string, params: any[]) {
  if (params.length === 0 && /;\s*\S/.test(sql)) { const rs = await d.exec(sql); return rs[rs.length - 1] || { rows: [], affectedRows: 0 }; }
  return d.query(sql, params);
}
const toPg = (sql: string) => { let i = 0; return sql.replace(/\?/g, () => '$' + ++i); };
const norm = (v: any) => (v === undefined ? null : v);

async function exec(sql: string, params: any[]): Promise<{ rows: any[]; changes: number }> {
  const t = als.getStore();
  if (t) return t.q(sql, params);
  const h = await pool();
  if (h.kind === 'pg') { const r = await h.p.query(sql, params); return { rows: r.rows, changes: r.rowCount ?? 0 }; }
  // PGlite is a single connection: serialise.
  const run = h.chain.then(async () => { const r = await liteQ(h.d, sql, params); return { rows: r.rows as any[], changes: r.affectedRows ?? 0 }; });
  h.chain = run.catch(() => undefined);
  return run;
}

export async function all<T = any>(sql: string, ...p: any[]): Promise<T[]> { return (await exec(toPg(sql), p.map(norm))).rows.map((r) => ({ ...r })) as T[]; }
export async function get<T = any>(sql: string, ...p: any[]): Promise<T | undefined> { const r = (await all<T>(sql, ...p))[0]; return r; }
export async function run(sql: string, ...p: any[]) {
  let s = sql; const m = /^\s*INSERT\s+INTO\s+(\w+)/i.exec(sql);
  const wantsId = !!m && !NO_ID.has(m[1].toLowerCase()) && !/RETURNING/i.test(sql);
  if (wantsId) s += ' RETURNING id';
  const r = await exec(toPg(s), p.map(norm));
  return { changes: r.changes, lastInsertRowid: wantsId ? Number(r.rows[0]?.id) : 0 };
}

/** Run fn inside a transaction. All db calls made inside (via AsyncLocalStorage) use the same connection. */
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (als.getStore()) return fn(); // already inside a transaction
  const h = await pool();
  if (h.kind === 'pg') {
    const c = await h.p.connect();
    try {
      await c.query('BEGIN');
      const r = await als.run({ q: async (sql, p) => { const x = await c.query(sql, p); return { rows: x.rows, changes: x.rowCount ?? 0 }; } }, fn);
      await c.query('COMMIT'); return r;
    } catch (e) { try { await c.query('ROLLBACK'); } catch {} throw e; } finally { c.release(); }
  }
  const prev = h.chain; let release!: () => void;
  h.chain = new Promise<void>((r) => { release = r; });
  await prev;
  try {
    await h.d.query('BEGIN');
    const r = await als.run({ q: async (sql, p) => { const x = await liteQ(h.d, sql, p); return { rows: x.rows, changes: x.affectedRows ?? 0 }; } }, fn);
    await h.d.query('COMMIT'); return r;
  } catch (e) { try { await h.d.query('ROLLBACK'); } catch {} throw e; } finally { release(); }
}

export async function migrate(dir = path.join(process.cwd(), 'migrations')) {
  await run('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (now()::text))');
  const done = new Set((await all('SELECT name FROM schema_migrations')).map((r: any) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];
  for (const f of files) {
    if (done.has(f)) continue;
    const sqlText = fs.readFileSync(path.join(dir, f), 'utf8');
    await tx(async () => {
      await exec(sqlText, []);
      await run('INSERT INTO schema_migrations(name) VALUES (?)', f);
    });
    applied.push(f);
  }
  return applied;
}

export async function audit(actorId: number | null, action: string, entity: string, entityId: string | number | null, detail = '') {
  await run('INSERT INTO audit_logs(actor_id,action,entity,entity_id,detail) VALUES (?,?,?,?,?)', actorId, action, entity, entityId == null ? null : String(entityId), detail);
}

export async function setting(key: string, fallback = ''): Promise<string> {
  return (await get<{ value: string }>('SELECT value FROM settings WHERE key=?', key))?.value ?? fallback;
}
export async function setSetting(key: string, value: string) {
  await run('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
}
