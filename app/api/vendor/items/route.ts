import { z } from 'zod';
import { api, requireRole, vendorOf, HttpError } from '@/lib/session';
import { setFulfilment } from '@/lib/shop';
import { wrap } from '@/lib/guard';
export const POST = api(async (req) => {
  const u = await requireRole('vendor', 'admin'); const v = await vendorOf(u);
  const b = z.object({ itemId: z.number().int(), status: z.enum(['shipped', 'delivered']), carrier: z.string().max(40).optional(), trackingNumber: z.string().max(60).optional() }).parse(await req.json());
  if (b.status === 'shipped' && !b.trackingNumber) throw new HttpError(400, 'Enter the real tracking number from the carrier (shipping updates are never simulated)');
  await wrap(async () => await setFulfilment(b.itemId, b.status, { id: u.id, role: u.role, vendorId: v?.id }, { carrier: b.carrier, number: b.trackingNumber })); return { ok: true };
});
