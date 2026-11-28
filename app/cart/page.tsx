import Link from 'next/link';
import { ctx, needUser } from '@/lib/page';
import { quote } from '@/lib/shop';
import { money } from '@/lib/i18n';
import { QtyControl } from '@/components/client';
export default async function Cart({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await needUser('/cart'); const { locale, d, cur } = await ctx(); const sp = await searchParams;
  let q; let err = ''; try { q = await quote(u.id, sp.code); } catch (e: any) { err = e.message; q = await quote(u.id); }
  return (<div className="max-w-4xl mx-auto"><h1 className="h-serif text-4xl mb-8">{d.cart}</h1>
    {q.lines.length === 0 ? <p>{d.empty} <Link className="underline" href="/shop">{d.shop}</Link></p> : <>
      <div className="divide-y divide-ink/10">{q.lines.map((l: any) => (<div key={l.variant_id} className="flex gap-4 py-4">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={l.image} alt="" className="w-24 h-28 object-cover bg-sand" />
        <div className="flex-1"><Link href={`/product/${l.slug}`} className="font-medium">{locale === 'ar' && l.title_ar ? l.title_ar : l.title_en}</Link><p className="text-sm text-ink/60">{l.color} / {l.size} · {l.store_name}</p>
          {l.qty > l.stock && <p className="text-sm text-red-700">Only {l.stock} left</p>}<div className="mt-2"><QtyControl variantId={l.variant_id} qty={l.qty} /></div></div><p>{money(l.line_cents, cur, locale)}</p></div>))}</div>
      <form className="flex gap-2 mt-6 max-w-sm" action="/cart"><input name="code" defaultValue={sp.code} placeholder="Discount code" className="input" /><button className="btn-ghost">Apply</button></form>{err && <p className="text-sm text-red-700 mt-1">{err}</p>}
      <dl className="mt-6 space-y-1 text-sm max-w-sm ms-auto"><div className="flex justify-between"><dt>{d.subtotal}</dt><dd>{money(q.subtotal, cur, locale)}</dd></div>{q.discount > 0 && <div className="flex justify-between text-moss"><dt>{d.discount}</dt><dd>-{money(q.discount, cur, locale)}</dd></div>}
        <div className="flex justify-between"><dt>{d.shipping}</dt><dd>{q.shipping ? money(q.shipping, cur, locale) : d.free}</dd></div><div className="flex justify-between font-semibold text-base border-t border-ink/20 pt-2"><dt>{d.total}</dt><dd>{money(q.total, cur, locale)}</dd></div></dl>
      <div className="text-end mt-6"><Link className="btn" href={'/checkout' + (sp.code && !err ? '?code=' + encodeURIComponent(sp.code) : '')}>{d.checkout}</Link></div></>}</div>);
}
