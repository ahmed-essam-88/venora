import { z } from 'zod';
import { api, requireRole } from '@/lib/session';
import { run, audit } from '@/lib/db';
export const POST = api(async (req) => {
  const a = await requireRole('admin');
  const b = z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), name_en: z.string().min(2).max(60), name_ar: z.string().min(2).max(60), audience: z.enum(['men', 'women', 'children', 'all']), kind: z.enum(['clothing', 'shoes', 'accessories', 'collection']) }).parse(await req.json());
  await run('INSERT INTO categories(slug,name_en,name_ar,audience,kind) VALUES (?,?,?,?,?)', b.slug, b.name_en, b.name_ar, b.audience, b.kind); await audit(a.id, 'category.create', 'category', b.slug); return { ok: true };
});
