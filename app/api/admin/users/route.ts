import { z } from 'zod';
import { api, requireRole, HttpError } from '@/lib/session';
import { get, run, audit } from '@/lib/db';
export const PATCH = api(async (req) => {
  const a = await requireRole('admin'); const b = z.object({ id: z.number().int(), role: z.enum(['customer', 'vendor', 'admin']).optional(), disabled: z.boolean().optional() }).parse(await req.json());
  if (b.id === a.id) throw new HttpError(400, 'You cannot change your own account here');
  if (!get('SELECT 1 FROM users WHERE id=?', b.id)) throw new HttpError(404, 'No such user');
  if (b.role) run('UPDATE users SET role=? WHERE id=?', b.role, b.id);
  if (b.disabled !== undefined) { run('UPDATE users SET disabled=? WHERE id=?', b.disabled ? 1 : 0, b.id); if (b.disabled) run('DELETE FROM sessions WHERE user_id=?', b.id); }
  audit(a.id, 'user.update', 'user', b.id, JSON.stringify(b)); return { ok: true };
});
