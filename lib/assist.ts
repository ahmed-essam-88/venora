// Rule-based discovery helpers (NOT AI) + optional Ollama chat. Nothing here calls a paid API.
import { all, get } from './db.ts';
import { effPrice } from './shop.ts';

const COLORS: Record<string, string[]> = {
  black: ['black', 'اسود', 'أسود'], white: ['white', 'ابيض', 'أبيض'], navy: ['navy', 'كحلي'], blue: ['blue', 'ازرق', 'أزرق'],
  red: ['red', 'احمر', 'أحمر'], green: ['green', 'olive', 'اخضر', 'أخضر', 'زيتي'], beige: ['beige', 'sand', 'بيج', 'رملي'],
  grey: ['grey', 'gray', 'رمادي'], brown: ['brown', 'camel', 'بني', 'جملي'], pink: ['pink', 'rose', 'وردي'], yellow: ['yellow', 'mustard', 'اصفر', 'أصفر'],
};
const AUD: Record<string, string[]> = { men: ['men', "men's", 'man', 'male', 'رجالي', 'رجال'], women: ['women', "women's", 'woman', 'female', 'نسائي', 'حريمي', 'نساء'], children: ['kids', 'kid', 'children', 'child', 'boys', 'girls', 'اطفال', 'أطفال', 'ولادي', 'بناتي'] };
const KIND: Record<string, string[]> = { shoes: ['shoes', 'sneakers', 'boots', 'sandals', 'حذاء', 'جزمة', 'كوتشي'], accessories: ['accessories', 'bag', 'belt', 'scarf', 'watch', 'اكسسوار', 'شنطة', 'حزام', 'وشاح'], clothing: ['shirt', 'tee', 't-shirt', 'dress', 'jacket', 'coat', 'jeans', 'hoodie', 'trousers', 'pants', 'قميص', 'فستان', 'جاكيت', 'بنطلون', 'هودي'] };
const OCCASION: Record<string, string[]> = {
  wedding: ['wedding', 'formal', 'dress', 'blazer', 'suit', 'heels', 'فرح', 'رسمي'],
  office: ['office', 'work', 'smart', 'shirt', 'blazer', 'trousers', 'شغل', 'مكتب'],
  casual: ['casual', 'everyday', 'tee', 'jeans', 'hoodie', 'sneakers', 'كاجوال'],
  winter: ['winter', 'cold', 'coat', 'jacket', 'wool', 'hoodie', 'شتاء', 'شتوي'],
  summer: ['summer', 'hot', 'linen', 'cotton', 'sandals', 'صيف', 'صيفي'],
};
const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

export function parseQuery(raw: string) {
  const q = raw.toLowerCase();
  const out: any = { colors: [], occasions: [], terms: [] };
  for (const [k, w] of Object.entries(AUD)) if (has(q, w)) out.audience = k;
  for (const [k, w] of Object.entries(KIND)) if (has(q, w)) out.kind = k;
  for (const [k, w] of Object.entries(COLORS)) if (has(q, w)) out.colors.push(k);
  for (const [k, w] of Object.entries(OCCASION)) if (has(q, w)) { out.occasions.push(k); out.terms.push(...w.filter((x) => /^[a-z]/.test(x))); }
  const m = q.match(/(?:under|below|less than|max|اقل من|أقل من|تحت)\s*(\d{2,6})/);
  if (m) out.maxPrice = Number(m[1]) * 100;
  return out;
}

export async function searchProducts(raw: string, limit = 12) {
  const p = parseQuery(raw);
  const rows = await all<any>(`SELECT p.*, c.audience, c.kind, c.slug cat_slug, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image,
      (SELECT string_agg(DISTINCT color, ',') FROM variants WHERE product_id=p.id AND stock>0) colors,
      (SELECT COALESCE(SUM(stock),0) FROM variants WHERE product_id=p.id) stock
    FROM products p JOIN categories c ON c.id=p.category_id JOIN vendors v ON v.id=p.vendor_id WHERE p.status='published' AND v.status='verified'`);
  const words = raw.toLowerCase().split(/[^a-z0-9\u0600-\u06ff']+/).filter((w) => w.length > 2);
  const scored = rows.map((r) => {
    let s = 0; const why: string[] = [];
    if (p.audience && (r.audience === p.audience)) { s += 3; why.push(p.audience); } else if (p.audience && r.audience !== 'all') s -= 100;
    if (p.kind && r.kind === p.kind) { s += 3; why.push(p.kind); }
    const cols = (r.colors || '').toLowerCase();
    for (const c of p.colors) if (COLORS[c].some((w) => cols.includes(w) || r.title_en.toLowerCase().includes(w))) { s += 2; why.push(c); }
    if (p.maxPrice) { if (effPrice(r) <= p.maxPrice) { s += 2; why.push('price'); } else s -= 6; }
    const hay = (r.title_en + ' ' + r.title_ar + ' ' + r.description_en + ' ' + r.brand + ' ' + r.material).toLowerCase();
    for (const w of [...words, ...p.terms]) if (hay.includes(w)) { s += 1; }
    if (r.stock <= 0) s -= 3;
    return { ...r, score: s, why };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
  return { parsed: p, results: scored, method: 'keyword-and-rule matching (no AI model used)' };
}

// ---- colour coordination (colour wheel rules on real hex values) ----
function hsl(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16); const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
export function colorMatch(a: string, b: string): { ok: boolean; rule: string } {
  const A = hsl(a), B = hsl(b);
  const neutral = (c: ReturnType<typeof hsl>) => c.s < 0.15 || c.l < 0.12 || c.l > 0.9;
  if (neutral(A) || neutral(B)) return { ok: true, rule: 'neutral pairs with anything' };
  const diff = Math.min(Math.abs(A.h - B.h), 360 - Math.abs(A.h - B.h));
  if (diff < 35) return { ok: true, rule: 'analogous (neighbouring hues)' };
  if (diff > 150) return { ok: true, rule: 'complementary (opposite hues)' };
  if (Math.abs(diff - 120) < 20) return { ok: true, rule: 'triadic' };
  return { ok: false, rule: 'hues clash' };
}
export async function outfitFor(productId: number) {
  const p = await get<any>(`SELECT p.*, c.audience, c.kind FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=?`, productId);
  if (!p) return null;
  const base = await get<any>('SELECT color_hex, color FROM variants WHERE product_id=? AND stock>0 ORDER BY id LIMIT 1', productId) || await get<any>('SELECT color_hex, color FROM variants WHERE product_id=? LIMIT 1', productId);
  const wantKinds = p.kind === 'clothing' ? ['shoes', 'accessories'] : p.kind === 'shoes' ? ['clothing', 'accessories'] : ['clothing', 'shoes'];
  const picks: any[] = [];
  for (const k of wantKinds) {
    const cands = await all<any>(`SELECT p.*, c.kind, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image,
        (SELECT color_hex FROM variants WHERE product_id=p.id AND stock>0 ORDER BY id LIMIT 1) hex, (SELECT color FROM variants WHERE product_id=p.id AND stock>0 ORDER BY id LIMIT 1) color
      FROM products p JOIN categories c ON c.id=p.category_id JOIN vendors v ON v.id=p.vendor_id
      WHERE p.status='published' AND v.status='verified' AND c.kind=? AND (c.audience=? OR c.audience='all') AND p.id!=? AND EXISTS (SELECT 1 FROM variants WHERE product_id=p.id AND stock>0)`, k, p.audience, productId);
    for (const c of cands) { const m = colorMatch(base.color_hex, c.hex); if (m.ok) { picks.push({ ...c, rule: m.rule }); break; } }
  }
  return { base: { id: p.id, title: p.title_en, color: base.color }, picks, method: 'colour-wheel rules, no AI model used' };
}

export async function recommendFor(userId: number | null, limit = 8) {
  const seen = new Map<string, number>();
  const bump = (k: string, w: number) => seen.set(k, (seen.get(k) || 0) + w);
  if (userId) {
    for (const r of await all<any>(`SELECT c.id cid, c.audience FROM wishlist w JOIN products p ON p.id=w.product_id JOIN categories c ON c.id=p.category_id WHERE w.user_id=?`, userId)) { bump('c' + r.cid, 3); bump('a' + r.audience, 1); }
    for (const r of await all<any>(`SELECT p.category_id cid FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN variants v ON v.id=oi.variant_id JOIN products p ON p.id=v.product_id WHERE o.user_id=?`, userId)) bump('c' + r.cid, 2);
    const prefs = JSON.parse((await get<any>('SELECT prefs FROM users WHERE id=?', userId))?.prefs || '{}');
    for (const a of prefs.audiences || []) bump('a' + a, 3);
    for (const c of prefs.colors || []) bump('col' + c, 2);
  }
  const rows = await all<any>(`SELECT p.*, c.audience, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image,
      (SELECT string_agg(DISTINCT lower(color), ',') FROM variants WHERE product_id=p.id) colors,
      (SELECT COALESCE(SUM(oi.qty),0) FROM order_items oi JOIN variants v ON v.id=oi.variant_id WHERE v.product_id=p.id) sold,
      (SELECT COALESCE(SUM(stock),0) FROM variants WHERE product_id=p.id) stock
    FROM products p JOIN categories c ON c.id=p.category_id JOIN vendors v ON v.id=p.vendor_id WHERE p.status='published' AND v.status='verified'`);
  return rows.map((r) => {
    let s = Math.log(1 + r.sold); const why: string[] = [];
    if (seen.get('c' + r.category_id)) { s += seen.get('c' + r.category_id)!; why.push('similar to items you saved or bought'); }
    if (seen.get('a' + r.audience)) { s += seen.get('a' + r.audience)!; why.push('matches your saved preferences'); }
    for (const [k, v] of seen) if (k.startsWith('col') && (r.colors || '').includes(k.slice(3))) { s += v; why.push('in a colour you like'); break; }
    if (!why.length && r.sold > 0) why.push('popular right now');
    if (r.stock <= 0) s -= 100;
    return { ...r, score: s, why };
  }).sort((a, b) => b.score - a.score).slice(0, limit);
}

// ---- optional Ollama (local LLM). No fake fallback: if it is down we say so. ----
export const ollamaUrl = () => process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
export const ollamaModel = () => process.env.OLLAMA_MODEL || 'qwen2.5:1.5b';
export async function aiStatus() {
  try {
    const r = await fetch(ollamaUrl() + '/api/tags', { signal: AbortSignal.timeout(2000) });
    const j: any = await r.json(); const models = (j.models || []).map((m: any) => m.name);
    const ready = models.includes(ollamaModel());
    return { available: ready, url: ollamaUrl(), model: ollamaModel(), installed: models, message: ready ? 'ready' : `Ollama is running but model "${ollamaModel()}" is not installed. Run: ollama pull ${ollamaModel()}` };
  } catch { return { available: false, url: ollamaUrl(), model: ollamaModel(), installed: [], message: 'Ollama is not reachable. Install from ollama.com and run it locally; see docs/AI.md. Keyword search and colour matching still work without it.' }; }
}
export async function aiChat(system: string, user: string) {
  const r = await fetch(ollamaUrl() + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(120000),
    body: JSON.stringify({ model: ollamaModel(), stream: false, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) });
  if (!r.ok) throw new Error('Ollama error ' + r.status);
  return ((await r.json()) as any).message?.content as string;
}
