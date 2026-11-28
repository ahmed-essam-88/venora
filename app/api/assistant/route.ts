import { z } from 'zod';
import { api, currentUser, HttpError } from '@/lib/session';
import { aiChat, aiStatus, outfitFor, recommendFor, searchProducts } from '@/lib/assist';
import { all, get } from '@/lib/db';
export const GET = api(async (req) => {
  const q = new URL(req.url).searchParams; const kind = q.get('kind');
  if (kind === 'status') return aiStatus();
  if (kind === 'outfit') return await outfitFor(Number(q.get('product'))) || new Response('{"error":"Not found"}', { status: 404 });
  if (kind === 'recommend') { const u = await currentUser(); return { items: await recommendFor(u?.id ?? null), method: 'saved preferences + purchase history + popularity rules (no AI model)' }; }
  throw new HttpError(400, 'Unknown kind');
});
const S = z.object({ message: z.string().min(2).max(500), mode: z.enum(['chat', 'describe']).default('chat'), productId: z.number().int().optional() });
export const POST = api(async (req) => {
  const b = S.parse(await req.json());
  const st = await aiStatus();
  if (!st.available) return Response.json({ error: 'AI model unavailable', detail: st.message }, { status: 503 });
  if (b.mode === 'describe') {
    const p = b.productId ? await get<any>('SELECT title_en,material,care,brand FROM products WHERE id=?', b.productId) : null;
    const text = await aiChat('You write short, factual fashion product descriptions (max 70 words). Use only the facts given. No body or appearance judgements.', (p ? `Product: ${p.title_en}. Brand: ${p.brand}. Material: ${p.material}. Care: ${p.care}. ` : '') + `Seller notes: ${b.message}`);
    return { text, model: st.model, generated: true };
  }
  const found = (await searchProducts(b.message, 6)).results;
  const ctx = found.map((p: any) => `${p.title_en} (${p.brand}, ${p.colors}, ${(p.price_cents / 100)} EGP)`).join('; ') || 'no matching products';
  const text = await aiChat('You are a fashion shopping assistant. Recommend only from the provided catalogue list. Focus on clothing preferences, colours, occasions and practical attributes. Never comment on bodies or looks of people.', `Customer: ${b.message}\nCatalogue matches: ${ctx}`);
  return { text, model: st.model, products: found.map((p: any) => ({ slug: p.slug, title: p.title_en })), generated: true };
});
void all;
