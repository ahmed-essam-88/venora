import { z } from 'zod';
import { api, requireRole } from '@/lib/session';
import { run, audit } from '@/lib/db';
export const POST = api(async (req) => {
  const a = await requireRole('admin');
  const b = z.object({ code: z.string().regex(/^[A-Za-z0-9_-]{3,30}$/), kind: z.enum(['percent', 'fixed']), value: z.number().positive().max(1e7), minSubtotal: z.number().min(0).default(0), maxUses: z.number().int().positive().nullable().optional(), expiresAt: z.string().nullable().optional() }).parse(await req.json());
  const value = b.kind === 'percent' ? Math.min(100, Math.round(b.value)) : Math.round(b.value * 100);
  await run('INSERT INTO discounts(code,kind,value,min_subtotal_cents,max_uses,expires_at) VALUES (?,?,?,?,?,?)', b.code.toUpperCase(), b.kind, value, Math.round(b.minSubtotal * 100), b.maxUses ?? null, b.expiresAt || null);
  await audit(a.id, 'discount.create', 'discount', b.code); return { ok: true };
});
export const PATCH = api(async (req) => {
  const a = await requireRole('admin'); const b = z.object({ id: z.number().int(), active: z.boolean() }).parse(await req.json());
  await run('UPDATE discounts SET active=? WHERE id=?', b.active ? 1 : 0, b.id); await audit(a.id, 'discount.toggle', 'discount', b.id, String(b.active)); return { ok: true };
});
