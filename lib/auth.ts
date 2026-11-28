import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { all, get, run } from './db.ts';

export type Role = 'customer' | 'vendor' | 'admin';
export interface User { id: number; email: string; name: string; role: Role; locale: string; disabled: number }

const ARGON = { algorithm: 2 as const, memoryCost: 19456, timeCost: 2, parallelism: 1 }; // Argon2id
export const hashPassword = (pw: string) => hash(pw, ARGON);
export const checkPassword = (h: string, pw: string) => verify(h, pw);
const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const COOKIE = 'venora_session';
const TTL_DAYS = 14;

export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password needs letters and numbers';
  return null;
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString('base64url');
  const exp = new Date(Date.now() + TTL_DAYS * 864e5).toISOString();
  await run('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)', sha(token), userId, exp);
  return { token, maxAge: TTL_DAYS * 86400 };
}
export async function userForToken(token?: string | null): Promise<User | null> {
  if (!token) return null;
  const row = await get<any>(`SELECT u.id,u.email,u.name,u.role,u.locale,u.disabled,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?`, sha(token));
  if (!row || row.disabled || new Date(row.expires_at) < new Date()) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role, locale: row.locale, disabled: row.disabled };
}
export async function destroySession(token: string) { await run('DELETE FROM sessions WHERE token_hash=?', sha(token)); }

/** Simple brute-force throttle: 8 failures / 15 min per key. */
export async function throttled(key: string) {
  const since = Date.now() - 15 * 60e3;
  await run('DELETE FROM login_attempts WHERE at < ?', since);
  return (await all('SELECT 1 FROM login_attempts WHERE key=? AND at>=?', key, since)).length >= 8;
}
export const recordFailure = async (key: string) => await run('INSERT INTO login_attempts(key,at) VALUES (?,?)', key, Date.now());

export const cookieOpts = (maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.COOKIE_SECURE === '1' || !!process.env.VERCEL, path: '/', maxAge });
