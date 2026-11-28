import { z } from 'zod';
import { api, requireRole, HttpError } from '@/lib/session';
import { get, run } from '@/lib/db';
export const POST = api(async (req) => {
  const u = await requireRole(); const b = z.object({ productId: z.number().int(), rating: z.number().int().min(1).max(5), body: z.string().max(1000) }).parse(await req.json());
  const bought = await get(`SELECT 1 FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN variants v ON v.id=oi.variant_id WHERE o.user_id=? AND v.product_id=? AND oi.fulfilment='delivered'`, u.id, b.productId);
  if (!bought) throw new HttpError(403, 'Only customers with a delivered order can review this product');
  await run(`INSERT INTO reviews(product_id,user_id,rating,body) VALUES (?,?,?,?) ON CONFLICT(product_id,user_id) DO UPDATE SET rating=excluded.rating, body=excluded.body`, b.productId, u.id, b.rating, b.body);
  return { ok: true };
});
