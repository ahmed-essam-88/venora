import { z } from 'zod';
import { api, currentUser, requireRole } from '@/lib/session';
import { run } from '@/lib/db';
export const GET = api(async () => ({ user: await currentUser() }));
const P = z.object({ locale: z.enum(['en', 'ar']).optional(), audiences: z.array(z.enum(['men', 'women', 'children'])).optional(), colors: z.array(z.string().max(20)).max(10).optional() });
export const PATCH = api(async (req) => {
  const u = await requireRole(); const b = P.parse(await req.json());
  if (b.locale) await run('UPDATE users SET locale=? WHERE id=?', b.locale, u.id);
  if (b.audiences || b.colors) await run('UPDATE users SET prefs=? WHERE id=?', JSON.stringify({ audiences: b.audiences || [], colors: b.colors || [] }), u.id);
  return { ok: true };
});
