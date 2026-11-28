import { z } from 'zod';
import { api, requireRole, vendorOf, HttpError } from '@/lib/session';
import { requestReturn, resolveReturn } from '@/lib/shop';
import { wrap } from '@/lib/guard';
export const POST = api(async (req) => {
  const u = await requireRole(); const b = z.object({ orderItemId: z.number().int(), kind: z.enum(['return', 'exchange']), reason: z.string().max(500) }).parse(await req.json());
  await wrap(async () => await requestReturn(u.id, b.orderItemId, b.kind, b.reason)); return { ok: true };
});
export const PATCH = api(async (req) => {
  const u = await requireRole('vendor', 'admin'); const b = z.object({ id: z.number().int(), status: z.enum(['approved', 'rejected', 'received', 'refunded']) }).parse(await req.json());
  const v = u.role === 'vendor' ? await vendorOf(u) : null; if (u.role === 'vendor' && v?.status !== 'verified') throw new HttpError(403, 'Store not verified');
  await wrap(async () => await resolveReturn(b.id, b.status, { id: u.id, role: u.role, vendorId: v?.id })); return { ok: true };
});
