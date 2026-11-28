import { z } from 'zod';
import { api, requireRole, HttpError } from '@/lib/session';
import { get, run, audit } from '@/lib/db';
export const PATCH = api(async (req) => {
  const a = await requireRole('admin'); const b = z.object({ id: z.number().int(), status: z.enum(['pending', 'published', 'rejected', 'archived']) }).parse(await req.json());
  if (!await get('SELECT 1 FROM products WHERE id=?', b.id)) throw new HttpError(404, 'No such product');
  await run('UPDATE products SET status=? WHERE id=?', b.status, b.id); await audit(a.id, 'product.moderate', 'product', b.id, b.status); return { ok: true };
});
