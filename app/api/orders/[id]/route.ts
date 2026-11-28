import { z } from 'zod';
import { api, requireRole, HttpError } from '@/lib/session';
import { cancelOrder, submitTransferReference, ShopError, markPaid, rejectPayment, confirmOrder } from '@/lib/shop';
const wrap = async <T,>(f: () => Promise<T> | T) => { try { return await f(); } catch (e) { if (e instanceof ShopError) throw new HttpError(e.status, e.message); throw e; } };
const S = z.discriminatedUnion('action', [
  z.object({ action: z.literal('cancel') }), z.object({ action: z.literal('reference'), reference: z.string().max(80) }),
  z.object({ action: z.literal('verify-payment') }), z.object({ action: z.literal('reject-payment') }), z.object({ action: z.literal('mark-cod-paid') }), z.object({ action: z.literal('confirm') }),
]);
export const POST = api(async (req, ctx) => {
  const u = await requireRole(); const id = Number((await ctx.params).id); const b = S.parse(await req.json());
  return wrap(async () => {
    switch (b.action) {
      case 'cancel': await cancelOrder(id, u); break;
      case 'reference': await submitTransferReference(id, u.id, b.reference); break;
      default: {
        if (u.role !== 'admin' && !(u.role === 'vendor' && b.action === 'confirm')) throw new HttpError(403, 'Not allowed');
        if (b.action === 'verify-payment' || b.action === 'mark-cod-paid') await markPaid(id, u.id, b.action);
        else if (b.action === 'reject-payment') await rejectPayment(id, u.id);
        else await confirmOrder(id, u.id);
      }
    }
    return { ok: true };
  });
});
