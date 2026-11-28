// SQLite via Node's built-in node:sqlite (no native build, no paid service).
import path from 'node:path';
import fs from 'node:fs';
type Sqlite = { DatabaseSync: new (p: string) => any };
const sqlite = (process as any).getBuiltinModule('node:sqlite') as Sqlite;

export const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/venora-data' : path.join(process.cwd(), 'data'));
const g = globalThis as any;

export function db(): any {
  if (!g.__venoraDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const file = process.env.DATABASE_FILE || path.join(DATA_DIR, 'venora.db');
    const d = new sqlite.DatabaseSync(file);
    d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    g.__venoraDb = d;
  }
  return g.__venoraDb;
}
export function closeDb() { if (g.__venoraDb) { g.__venoraDb.close(); g.__venoraDb = null; } }

export function all<T = any>(sql: string, ...p: any[]): T[] { return (db().prepare(sql).all(...p) as any[]).map((r) => ({ ...r })) as T[]; }
export function get<T = any>(sql: string, ...p: any[]): T | undefined { const r = db().prepare(sql).get(...p); return r ? ({ ...r } as T) : undefined; }
export function run(sql: string, ...p: any[]) { return db().prepare(sql).run(...p) as { changes: number; lastInsertRowid: number }; }

/** Run fn inside an IMMEDIATE transaction (write lock up front = no oversell races). */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec('BEGIN IMMEDIATE');
  try { const r = fn(); d.exec('COMMIT'); return r; }
  catch (e) { d.exec('ROLLBACK'); throw e; }
}

export function migrate(dir = path.join(process.cwd(), 'migrations')) {
  const d = db();
  d.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
  const done = new Set(all('SELECT name FROM schema_migrations').map((r: any) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];
  for (const f of files) {
    if (done.has(f)) continue;
    tx(() => { d.exec(fs.readFileSync(path.join(dir, f), 'utf8')); run('INSERT INTO schema_migrations(name) VALUES (?)', f); });
    applied.push(f);
  }
  return applied;
}

export function audit(actorId: number | null, action: string, entity: string, entityId: string | number | null, detail = '') {
  run('INSERT INTO audit_logs(actor_id,action,entity,entity_id,detail) VALUES (?,?,?,?,?)', actorId, action, entity, entityId == null ? null : String(entityId), detail);
}

export function setting(key: string, fallback = ''): string {
  return get<{ value: string }>('SELECT value FROM settings WHERE key=?', key)?.value ?? fallback;
}
export function setSetting(key: string, value: string) {
  run('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
}
