import { notFound } from 'next/navigation';
import Link from 'next/link';
import { all, get } from '@/lib/db';
import { ctx } from '@/lib/page';
import { effPrice } from '@/lib/shop';
import { money } from '@/lib/i18n';
import { outfitFor } from '@/lib/assist';
import { BuyBox, WishlistButton, JsonForm } from '@/components/client';
export default async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const { locale, d, cur, user } = await ctx();
  const p = await get<any>(`SELECT p.*, c.audience, c.kind, v.store_name, v.slug vslug, v.status vstatus FROM products p JOIN categories c ON c.id=p.category_id JOIN vendors v ON v.id=p.vendor_id WHERE p.slug=?`, slug);
  const own = user && await get('SELECT 1 FROM vendors WHERE user_id=? AND id=?', user.id, p?.vendor_id);
  if (!p || ((p.status !== 'published' || p.vstatus !== 'verified') && user?.role !== 'admin' && !own)) notFound();
  const imgs = await all<any>('SELECT * FROM product_images WHERE product_id=? ORDER BY position', p.id);
  const variants = await all<any>('SELECT id,size,color,color_hex,stock FROM variants WHERE product_id=? ORDER BY id', p.id);
  const reviews = await all<any>('SELECT r.*, u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE product_id=? ORDER BY r.id DESC', p.id);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const eff = effPrice(p); const outfit = await outfitFor(p.id);
  const saved = !!(user && await get('SELECT 1 FROM wishlist WHERE user_id=? AND product_id=?', user.id, p.id));
  const canReview = user && await get(`SELECT 1 FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN variants v ON v.id=oi.variant_id WHERE o.user_id=? AND v.product_id=? AND oi.fulfilment='delivered'`, user.id, p.id);
  const total = variants.reduce((s, v) => s + v.stock, 0);
  return (<div className="space-y-16">
    {p.status !== 'published' && <p className="bg-sand p-3 text-sm">Preview: this product is {p.status} and not visible to shoppers.</p>}
    <div className="grid md:grid-cols-2 gap-10">
      <div className="grid grid-cols-2 gap-3">{imgs.map((i, n) => (/* eslint-disable-next-line @next/next/no-img-element */<img key={i.id} src={i.url} alt={i.alt} className={`w-full object-cover bg-sand ${n === 0 ? 'col-span-2' : ''}`} />))}</div>
      <div className="md:sticky md:top-28 self-start space-y-5">
        <div><p className="text-xs uppercase tracking-widest text-ink/50">{p.brand} · <Link href={`/shop?brand=${encodeURIComponent(p.brand)}`} className="underline">{p.store_name}</Link></p>
          <h1 className="h-serif text-4xl mt-2">{locale === 'ar' && p.title_ar ? p.title_ar : p.title_en}</h1>
          <p className="mt-3 text-xl">{eff < p.price_cents && <s className="text-ink/40 me-3 text-base">{money(p.price_cents, cur, locale)}</s>}{money(eff, cur, locale)}</p>
          {reviews.length > 0 && <p className="text-sm mt-1">★ {avg.toFixed(1)} ({reviews.length})</p>}</div>
        <p className="text-sm leading-relaxed text-ink/80">{locale === 'ar' && p.description_ar ? p.description_ar : p.description_en}</p>
        {total === 0 ? <p className="text-red-700">{d.out}</p> : <BuyBox variants={variants} labels={{ size: d.size, color: d.color, add: d.add, out: d.out, left: d.left }} price={money(eff, cur, locale)} />}
        <div className="flex gap-4 items-center text-sm">{user ? <><WishlistButton productId={p.id} saved={saved} /> <span>{d.wishlist}</span></> : <Link href="/login" className="underline">{d.login}</Link>}</div>
        <dl className="text-sm border-t border-ink/10 pt-4 space-y-2"><div><dt className="inline font-medium">{d.material}: </dt><dd className="inline">{p.material || '-'}</dd></div><div><dt className="inline font-medium">{d.care}: </dt><dd className="inline">{p.care || '-'}</dd></div>
          <div><dt className="inline font-medium">SKUs: </dt><dd className="inline text-ink/60">{variants.length} variants</dd></div></dl></div></div>
    {outfit && outfit.picks.length > 0 && <section><h2 className="h-serif text-2xl mb-1">Complete the look</h2><p className="text-xs text-ink/50 mb-4">Chosen by colour-wheel rules, not by an AI model.</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{outfit.picks.map((o: any) => (<Link key={o.id} href={`/product/${o.slug}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={o.image} alt={o.title_en} className="bg-sand w-full" /><p className="text-sm mt-2">{o.title_en}</p><p className="text-xs text-moss">{o.color}: {o.rule}</p></Link>))}</div></section>}
    <section><h2 className="h-serif text-2xl mb-4">{d.reviews}</h2>
      {reviews.map((r) => <div key={r.id} className="border-t border-ink/10 py-3 text-sm"><p>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} <b className="ms-2">{r.name}</b> <span className="text-ink/40 text-xs">{r.created_at.slice(0, 10)}</span></p><p>{r.body}</p></div>)}
      {reviews.length === 0 && <p className="text-sm text-ink/60">{d.empty}</p>}
      {canReview && <div className="max-w-md mt-4"><JsonForm url="/api/reviews" extra={{ productId: p.id }} submit="Post review" fields={[{ name: 'rating', label: 'Rating (1-5)', type: 'number', required: true }, { name: 'body', label: 'Review', type: 'textarea' }]} /></div>}
      {!canReview && <p className="text-xs text-ink/50 mt-3">Reviews are open to customers with a delivered order.</p>}</section></div>);
}
