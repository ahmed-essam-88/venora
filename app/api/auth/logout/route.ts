import { cookies } from 'next/headers';
import { api } from '@/lib/session';
import { COOKIE, destroySession } from '@/lib/auth';
export const POST = api(async () => { const c = await cookies(); const t = c.get(COOKIE)?.value; if (t) destroySession(t); c.delete(COOKIE); return { ok: true }; });
