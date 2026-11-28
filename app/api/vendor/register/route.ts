import { z } from 'zod';
import { api, requireRole, HttpError } from '@/lib/session';
import { get, run, audit } from '@/lib/db';
export const POST = api(async (req) => {
  const u = await requireRole('customer', 'vendor');
  const b = z.object({ storeName: z.string().min(2).max(60), description: z.string().max(500), phone: z.string().max(25).optional(), verification: z.string().min(10).max(2000) }).parse(await req.json());
  if (await get('SELECT 1 FROM vendors WHERE user_id=?', u.id)) throw new HttpError(409, 'You already have a store application');
  const slug = b.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store-' + u.id;
  if (await get('SELECT 1 FROM vendors WHERE slug=?', slug)) throw new HttpError(409, 'Store name is taken');
  await run('INSERT INTO vendors(user_id,slug,store_name,description,contact_phone,verification_info) VALUES (?,?,?,?,?,?)', u.id, slug, b.storeName, b.description, b.phone || null, b.verification);
  await run(`UPDATE users SET role='vendor' WHERE id=? AND role='customer'`, u.id);
  await audit(u.id, 'vendor.apply', 'vendor', slug);
  return { ok: true, status: 'pending' };
});
