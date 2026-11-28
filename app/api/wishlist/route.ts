import { z } from 'zod';
import { api, requireRole } from '@/lib/session';
import { get, run } from '@/lib/db';
export const POST = api(async (req) => {
  const u = await requireRole(); const { productId } = z.object({ productId: z.number().int() }).parse(await req.json());
  if (await get('SELECT 1 FROM wishlist WHERE user_id=? AND product_id=?', u.id, productId)) { await run('DELETE FROM wishlist WHERE user_id=? AND product_id=?', u.id, productId); return { saved: false }; }
  await run('INSERT INTO wishlist(user_id,product_id) VALUES (?,?)', u.id, productId); return { saved: true };
});
