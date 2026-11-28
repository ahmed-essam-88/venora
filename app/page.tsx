import Link from 'next/link';
import { all } from '@/lib/db';
import { ctx } from '@/lib/page';
import { recommendFor } from '@/lib/assist';
import { ProductCard } from '@/components/ProductCard';
const Q = `SELECT p.*, c.audience, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image FROM products p JOIN categories c ON c.id=p.category_id JOIN vendors v ON v.id=p.vendor_id WHERE p.status='published' AND v.status='verified'`;
export default async function Home() {
  const { locale, d, cur, user } = await ctx();
  const fresh = await all<any>(Q + ' ORDER BY p.id DESC LIMIT 8');
  const winter = await all<any>(Q + ` AND p.collection='winter' LIMIT 4`);
  const rec = await recommendFor(user?.id ?? null, 4);
  const saved = new Set(user ? (await all<any>('SELECT product_id FROM wishlist WHERE user_id=?', user.id)).map((r) => r.product_id) : []);
  return (<div className="space-y-20">
    <section className="grid md:grid-cols-2 gap-8 items-center">
      <div className="fade-up"><p className="text-xs tracking-[0.4em] uppercase text-clay mb-4">Autumn / Winter 2026</p>
        <h1 className="h-serif text-5xl md:text-7xl leading-[1.05]">{d.heroTitle}</h1><p className="mt-5 text-lg text-ink/70 max-w-md">{d.heroSub}</p>
        <div className="mt-8 flex gap-3"><Link href="/shop?audience=women" className="btn">{d.women}</Link><Link href="/shop?audience=men" className="btn-ghost">{d.men}</Link><Link href="/shop?audience=children" className="btn-ghost">{d.children}</Link></div></div>
      <div className="grid grid-cols-2 gap-3">{fresh.slice(0, 4).map((p, i) => (/* eslint-disable-next-line @next/next/no-img-element */<img key={p.id} src={p.image} alt={p.title_en} className={`w-full aspect-[6/7] object-cover fade-up ${i % 2 ? 'mt-8' : ''}`} />))}</div></section>
    <section><h2 className="h-serif text-3xl mb-6">{d.newIn}</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-5">{fresh.map((p) => <ProductCard key={p.id} p={p} locale={locale} cur={cur} saved={saved.has(p.id)} />)}</div></section>
    {winter.length > 0 && <section className="bg-ink text-paper p-8 md:p-12"><h2 className="h-serif text-3xl mb-1">{d.collections}: Winter Edit</h2><p className="text-paper/60 mb-6 text-sm">Coats, knits and layers.</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 [&_h3]:text-paper [&_p]:text-paper/80">{winter.map((p) => <ProductCard key={p.id} p={p} locale={locale} cur={cur} saved={saved.has(p.id)} />)}</div></section>}
    <section><h2 className="h-serif text-3xl mb-1">{d.forYou}</h2><p className="text-xs text-ink/50 mb-6">{user ? 'Based on your wishlist, orders and saved preferences.' : 'Popular right now. Sign in for picks based on your taste.'}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">{rec.map((p) => <ProductCard key={p.id} p={p} locale={locale} cur={cur} saved={saved.has(p.id)} why={p.why} />)}</div></section>
  </div>);
}
