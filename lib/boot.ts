// First-request bootstrap: apply migrations, seed catalog settings, and (demo mode) demo products and demo accounts.
// Safe under concurrency: serialised with a Postgres advisory lock, idempotent.
import { migrate, tx, run } from './db.ts';
import { seedDemo, seedCatalog } from './seed.ts';
/** Demo data (fake products + demo accounts) is seeded on Vercel or when DEMO_MODE=1; DEMO_MODE=0 turns it off. */
export const isDemo = () => process.env.DEMO_MODE === '1' || (!!process.env.VERCEL && process.env.DEMO_MODE !== '0');
const g = globalThis as any;
export function ensureReady(): Promise<void> {
  if (!g.__venoraReady) {
    g.__venoraReady = tx(async () => {
      await run('SELECT pg_advisory_xact_lock(7340211)');
      await migrate(); await seedCatalog();
      if (isDemo()) await seedDemo({ demoPassword: process.env.DEMO_PASSWORD || 'Demo12345' });
    }).catch((e) => { g.__venoraReady = null; throw e; });
  }
  return g.__venoraReady;
}
