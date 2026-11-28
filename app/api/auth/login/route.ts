import { z } from 'zod';
import { cookies } from 'next/headers';
import { api, HttpError } from '@/lib/session';
import { COOKIE, cookieOpts, createSession, checkPassword, throttled, recordFailure } from '@/lib/auth';
import { get } from '@/lib/db';
import { ensureReady } from '@/lib/boot';
const S = z.object({ email: z.string().email(), password: z.string().max(200) });
export const POST = api(async (req) => {
  await ensureReady();
  const b = S.parse(await req.json()); const email = b.email.trim().toLowerCase();
  const key = email + '|' + (req.headers.get('x-forwarded-for') || 'local');
  if (await throttled(key)) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
  const u = await get<any>('SELECT * FROM users WHERE email=?', email);
  if (!u || u.disabled || !(await checkPassword(u.password_hash, b.password))) { await recordFailure(key); throw new HttpError(401, 'Wrong email or password'); }
  const s = await createSession(u.id); (await cookies()).set(COOKIE, s.token, cookieOpts(s.maxAge));
  return { ok: true, role: u.role };
});
