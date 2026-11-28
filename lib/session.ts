import { cookies } from 'next/headers';
import { COOKIE, userForToken, type Role, type User } from './auth.ts';
import { get } from './db.ts';
import { ensureReady } from './boot.ts';

export async function currentUser(): Promise<User | null> {
  await ensureReady();
  return await userForToken((await cookies()).get(COOKIE)?.value);
}
export async function requireRole(...roles: Role[]): Promise<User> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Sign in required');
  if (roles.length && !roles.includes(u.role)) throw new HttpError(403, 'Not allowed');
  return u;
}
export async function vendorOf(u: User) { return await get<any>('SELECT * FROM vendors WHERE user_id=?', u.id); }
export class HttpError extends Error { status: number; constructor(status: number, msg: string) { super(msg); this.status = status; } }

export function api(handler: (req: Request, ctx: any) => Promise<any>) {
  return async (req: Request, ctx: any) => {
    try {
      await ensureReady();
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const o = req.headers.get('origin'); const h = req.headers.get('host');
        if (o && h && new URL(o).host !== h) throw new HttpError(403, 'Cross-origin request blocked');
      }
      const r = await handler(req, ctx);
      return r instanceof Response ? r : Response.json(r ?? { ok: true });
    } catch (e: any) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      if (e?.name === 'ZodError') return Response.json({ error: 'Invalid input', issues: e.issues?.map((i: any) => `${i.path.join('.')}: ${i.message}`) }, { status: 400 });
      console.error(e);
      return Response.json({ error: 'Server error' }, { status: 500 });
    }
  };
}
