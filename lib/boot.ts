// Demo mode (e.g. Vercel serverless): ephemeral SQLite in /tmp, auto-migrated and seeded on first request.
import { migrate } from './db.ts';
import { seedDemo, seedCatalog } from './seed.ts';
export const isDemo = () => process.env.DEMO_MODE === '1' || !!process.env.VERCEL;
const g = globalThis as any;
export async function ensureReady() {
  if (g.__venoraReady) return;
  migrate(); seedCatalog();
  if (isDemo()) await seedDemo({ demoPassword: process.env.DEMO_PASSWORD || 'Demo12345' });
  g.__venoraReady = true;
}
