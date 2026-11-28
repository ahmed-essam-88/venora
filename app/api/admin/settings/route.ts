import { z } from 'zod';
import { api, requireRole } from '@/lib/session';
import { all, setSetting, audit } from '@/lib/db';
const KEYS = ['currency', 'commission_pct', 'shipping_flat_cents', 'free_shipping_over_cents', 'cod_enabled', 'bank_enabled', 'business_name', 'business_details', 'bank_instructions'];
export const GET = api(async () => { await requireRole('admin'); return { settings: await all('SELECT * FROM settings') }; });
export const PUT = api(async (req) => {
  const u = await requireRole('admin'); const b = z.record(z.string(), z.string().max(1000)).parse(await req.json());
  for (const [k, v] of Object.entries(b)) { if (!KEYS.includes(k)) continue; if (k === 'commission_pct' && !(Number(v) >= 0 && Number(v) <= 60)) continue; await setSetting(k, v); await audit(u.id, 'settings.update', 'setting', k, v.slice(0, 60)); }
  return { ok: true };
});
