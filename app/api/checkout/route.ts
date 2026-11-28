import { z } from 'zod';
import { api, requireRole } from '@/lib/session';
import { checkout, ShopError } from '@/lib/shop';
import { HttpError } from '@/lib/session';
const S = z.object({ name: z.string().min(2).max(80), phone: z.string().min(6).max(25), address: z.string().min(5).max(200), city: z.string().min(2).max(60), country: z.string().min(2).max(60), method: z.enum(['cod', 'bank_transfer']), code: z.string().max(40).nullish() });
export const POST = api(async (req) => {
  const u = await requireRole(); const b = S.parse(await req.json());
  try { return await checkout(u.id, b); } catch (e) { if (e instanceof ShopError) throw new HttpError(e.status, e.message); throw e; }
});
