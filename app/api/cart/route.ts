import { z } from 'zod';
import { api, requireRole } from '@/lib/session';
import { addToCart, setCartQty, quote } from '@/lib/shop';
export const GET = api(async (req) => { const u = await requireRole(); return await quote(u.id, new URL(req.url).searchParams.get('code')); });
const S = z.object({ variantId: z.number().int(), qty: z.number().int().min(0).max(20) });
export const POST = api(async (req) => { const u = await requireRole(); const b = S.parse(await req.json()); await addToCart(u.id, b.variantId, b.qty); return { ok: true }; });
export const PATCH = api(async (req) => { const u = await requireRole(); const b = S.parse(await req.json()); await setCartQty(u.id, b.variantId, b.qty); return { ok: true }; });
