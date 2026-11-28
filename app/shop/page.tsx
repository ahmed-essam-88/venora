import Link from 'next/link';
import { all } from '@/lib/db';
import { ctx } from '@/lib/page';
import { effPrice } from '@/lib/shop';
import { ProductCard } from '@/components/ProductCard';
import { searchProducts } from '@/lib/assist';
export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams; const { locale, d, cur, user } = await ctx();
  const where: string[] = [`p.status='published'`, `v.status='verified'`]; const args: any[] = [];
  if (sp.audience) { where.push('c.audience=?'); args.push(sp.audience); }
  if (sp.kind) { where.push('c.kind=?'); args.push(sp.kind); }
  if (sp.cat) { where.push('c.slug=?'); args.push(sp.cat); }
  if (sp.brand) { where.push('p.brand=?'); args.push(sp.brand); }
  if (sp.color) { where.push('EXISTS (SELECT 1 FROM variants x WHERE x.product_id=p.id AND x.color=? AND x.stock>0)'); args.push(sp.color); }
  if (sp.size) { where.push('EXISTS (SELECT 1 FROM variants x WHERE x.product_id=p.id AND x.size=? AND x.stock>0)'); args.push(sp.size); }
  if (sp.collection) { where.push('p.collection=?'); args.push(sp.collection); }
  if (sp.sale) where.push('p.sale_price_cents IS NOT NULL AND p.sale_price_cents<p.price_cents');
  if (sp.instock) where.push('EXISTS (SELECT 1 FROM variants x WHERE x.product_id=p.id AND x.stock>0)');
  let rows = await all<any>(`SELECT p.*, c.audience, c.kind, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image, (SELECT COALESCE(SUM(oi.qty),0) FROM order_items oi JOIN variants x ON x.id=oi.variant_id WHERE x.product_id=p.id) sold
    FROM products p JOIN categories c ON c.id=p.category_id JOIN vendors v ON v.id=p.vendor_id WHERE ${where.join(' AND ')}`, ...args);
  let note = '';
  if (sp.q) { const s = await searchProducts(sp.q, 60); const ids = new Map(s.results.map((r: any, i: number) => [r.id, i])); rows = rows.filter((r) => ids.has(r.id)).sort((a, b) => ids.get(a.id)! - ids.get(b.id)!); note = s.method; }
  const min = sp.min ? Number(sp.min) * 100 : 0, max = sp.max ? Number(sp.max) * 100 : Infinity;
  rows = rows.filter((r) => effPrice(r) >= min && effPrice(r) <= max);
  if (sp.sort === 'price_asc') rows.sort((a, b) => effPrice(a) - effPrice(b)); else if (sp.sort === 'price_desc') rows.sort((a, b) => effPrice(b) - effPrice(a)); else if (sp.sort === 'popular') rows.sort((a, b) => b.sold - a.sold); else if (!sp.q) rows.sort((a, b) => b.id - a.id);
  const brands = (await all<any>(`SELECT DISTINCT brand FROM products WHERE status='published' ORDER BY brand`)).map((r) => r.brand);
  const colors = (await all<any>(`SELECT DISTINCT color FROM variants ORDER BY color`)).map((r) => r.color);
  const sizes = (await all<any>(`SELECT DISTINCT size FROM variants ORDER BY size`)).map((r) => r.size);
  const cats = await all<any>('SELECT * FROM categories ORDER BY id');
  const saved = new Set(user ? (await all<any>('SELECT product_id FROM wishlist WHERE user_id=?', user.id)).map((r) => r.product_id) : []);
  return (<div className="grid md:grid-cols-[240px_1fr] gap-8">
    <form className="space-y-4 text-sm md:sticky md:top-28 self-start" action="/shop">
      <input name="q" defaultValue={sp.q} placeholder={d.search} className="input" />
      {[['audience', ['men', 'women', 'children']], ['cat', cats.map((c) => c.slug)], ['brand', brands], ['color', colors], ['size', sizes]].map(([n, opts]: any) => (
        <label key={n} className="block"><span className="block mb-1 capitalize text-ink/60">{n}</span><select name={n} defaultValue={sp[n] || ''} className="input"><option value="">All</option>{opts.map((o: string) => <option key={o}>{o}</option>)}</select></label>))}
      <div className="grid grid-cols-2 gap-2"><input name="min" type="number" placeholder="Min" defaultValue={sp.min} className="input" /><input name="max" type="number" placeholder="Max" defaultValue={sp.max} className="input" /></div>
      <label className="flex gap-2 items-center"><input type="checkbox" name="sale" value="1" defaultChecked={!!sp.sale} /> {d.sale}</label>
      <label className="flex gap-2 items-center"><input type="checkbox" name="instock" value="1" defaultChecked={!!sp.instock} /> In stock only</label>
      <select name="sort" defaultValue={sp.sort || ''} className="input"><option value="">Newest</option><option value="popular">Most popular</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
      <button className="btn w-full">Apply</button><Link href="/shop" className="block text-center text-xs underline">Reset</Link></form>
    <div><p className="text-sm text-ink/60 mb-4">{rows.length} items{note && <span className="block text-xs">Search method: {note}</span>}</p>
      {rows.length ? <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">{rows.map((p) => <ProductCard key={p.id} p={p} locale={locale} cur={cur} saved={saved.has(p.id)} />)}</div> : <p>{d.empty}</p>}</div></div>);
}
