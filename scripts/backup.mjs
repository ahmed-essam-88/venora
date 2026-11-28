// Consistent online backup of the SQLite database + uploads. Usage: npm run backup  (restore: see docs/OPERATIONS.md)
import fs from 'node:fs'; import path from 'node:path';
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data'); const file = process.env.DATABASE_FILE || path.join(dir, 'venora.db');
const out = path.join(process.cwd(), 'backups', new Date().toISOString().replace(/[:.]/g, '-')); fs.mkdirSync(out, { recursive: true });
const db = new DatabaseSync(file); db.exec(`VACUUM INTO '${path.join(out, 'venora.db').replace(/'/g, "''")}'`); db.close();
const up = path.join(dir, 'uploads'); if (fs.existsSync(up)) fs.cpSync(up, path.join(out, 'uploads'), { recursive: true });
console.log('backup written to', out);
