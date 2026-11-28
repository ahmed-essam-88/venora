import { z } from 'zod';
import { api, requireRole, HttpError } from '@/lib/session';
import { get, run, audit } from '@/lib/db';
export const PATCH = api(async (req) => {
  const a = await requireRole('admin'); const b = z.object({ id: z.number().int(), status: z.enum(['pending', 'verified', 'rejected', 'suspended']).optional(), commission_pct: z.number().min(0).max(60).nullable().optional() }).parse(await req.json());
  if (!await get('SELECT 1 FROM vendors WHERE id=?', b.id)) throw new HttpError(404, 'No such vendor');
  if (b.status) await run('UPDATE vendors SET status=? WHERE id=?', b.status, b.id);
  if (b.commission_pct !== undefined) await run('UPDATE vendors SET commission_pct=? WHERE id=?', b.commission_pct, b.id);
  await audit(a.id, 'vendor.update', 'vendor', b.id, JSON.stringify(b)); return { ok: true };
});
