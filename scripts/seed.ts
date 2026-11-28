import { seedCatalog, seedDemo } from '../lib/seed.ts';
import { closeDb } from '../lib/db.ts';
const demo = process.env.SEED_DEMO !== '0';
await seedCatalog();
if (demo) console.log(await seedDemo({ demoPassword: process.env.DEMO_PASSWORD || 'Demo12345' }));
else console.log('catalog settings seeded, no demo products');
console.log('Admin: register with an email listed in ADMIN_EMAILS to become administrator.');
await closeDb();
