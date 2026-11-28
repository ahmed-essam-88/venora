import { z } from 'zod';
import { api, requireRole, vendorOf, HttpError } from '@/lib/session';
import { all, get, run, tx, audit } from '@/lib/db';
const V = z.object({ size: z.string().min(1).max(10), color: z.string().min(2).max(20), colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/), stock: z.number().int().min(0).max(100000), sku: z.string().min(2).max(40).optional() });
const P = z.object({ title_en: z.string().min(2).max(120), title_ar: z.string().max(120).default(''), description_en: z.string().max(3000), description_ar: z.string().max(3000).default(''), brand: z.string().min(1).max(60), categorySlug: z.string(), material: z.string().max(200).default(''), care: z.string().max(300).default(''),
  price: z.number().positive().max(1e7), salePrice: z.number().positive().nullable().optional(), images: z.array(z.string().regex(/^(\/api\/(art|uploads\/)[^\s]*|https:\/\/[^\s]+)$/)).max(8).default([]), variants: z.array(V).min(1).max(60) });
async function vendor() { const u = await requireRole('vendor'); const v = await vendorOf(u); if (!v) throw new HttpError(403, 'No store'); return { u, v }; }
export const GET = api(async () => { const { v } = await vendor(); return { products: await all('SELECT p.*, (SELECT COALESCE(SUM(stock),0) FROM variants WHERE product_id=p.id) stock FROM products p WHERE vendor_id=? ORDER BY id DESC', v.id) }; });
export const POST = api(async (req) => {
  const { u, v } = await vendor(); if (v.status !== 'verified') throw new HttpError(403, 'Your store must be verified by an administrator before you can publish products');
  const b = P.parse(await req.json()); const cat = await get<any>('SELECT id FROM categories WHERE slug=?', b.categorySlug); if (!cat) throw new HttpError(400, 'Unknown category');
  if (b.salePrice && b.salePrice >= b.price) throw new HttpError(400, 'Sale price must be lower than the regular price');
  const slug = b.title_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  const id = await tx(async () => {
    const r = await run(`INSERT INTO products(vendor_id,category_id,slug,title_en,title_ar,description_en,description_ar,brand,material,care,price_cents,sale_price_cents,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'pending')`,
      v.id, cat.id, slug, b.title_en, b.title_ar, b.description_en, b.description_ar, b.brand, b.material, b.care, Math.round(b.price * 100), b.salePrice ? Math.round(b.salePrice * 100) : null);
    const pid = Number(r.lastInsertRowid);
    for (const [i, url] of b.images.entries()) await run('INSERT INTO product_images(product_id,url,alt,position) VALUES (?,?,?,?)', pid, url, b.title_en, i);
    for (const [i, x] of b.variants.entries()) await run('INSERT INTO variants(product_id,sku,size,color,color_hex,stock) VALUES (?,?,?,?,?,?)', pid, (x.sku || `${slug.slice(0, 10)}-${i}`).toUpperCase(), x.size, x.color, x.colorHex, x.stock);
    await audit(u.id, 'product.submit', 'product', pid); return pid;
  });
  return { id, slug, status: 'pending' };
});
export const PATCH = api(async (req) => {
  const { u, v } = await vendor();
  const b = z.object({ variantId: z.number().int(), stock: z.number().int().min(0).max(100000) }).parse(await req.json());
  const cur = await get<any>('SELECT va.stock FROM variants va JOIN products p ON p.id=va.product_id WHERE va.id=? AND p.vendor_id=?', b.variantId, v.id);
  if (!cur) throw new HttpError(404, 'Variant not found');
  await tx(async () => { await run('UPDATE variants SET stock=? WHERE id=?', b.stock, b.variantId); await run('INSERT INTO stock_movements(variant_id,delta,reason) VALUES (?,?,?)', b.variantId, b.stock - cur.stock, 'adjust'); await audit(u.id, 'stock.adjust', 'variant', b.variantId, `${cur.stock}->${b.stock}`); });
  return { ok: true };
});
