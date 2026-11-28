import { migrate, closeDb } from '../lib/db.ts';
console.log('applied:', await migrate());
await closeDb();
