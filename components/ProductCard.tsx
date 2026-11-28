import Link from 'next/link';
import { effPrice } from '@/lib/shop';
import { money, type Locale } from '@/lib/i18n';
import { WishlistButton } from './client';
export function ProductCard({ p, locale, cur, saved, why }: { p: any; locale: Locale; cur: string; saved?: boolean; why?: string[] }) {
  const eff = effPrice(p); const sale = eff < p.price_cents;
  return (<Link href={`/product/${p.slug}`} className="group block fade-up">
    <div className="zoom relative overflow-hidden bg-sand aspect-[6/7]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.image} alt={p.title_en} className="w-full h-full object-cover" loading="lazy" />
      {sale && <span className="absolute top-2 start-2 bg-clay text-paper text-[10px] px-2 py-1 tracking-widest">-{Math.round((1 - eff / p.price_cents) * 100)}%</span>}
      <span className="absolute top-2 end-2 bg-paper/80 rounded-full w-8 h-8 grid place-items-center"><WishlistButton productId={p.id} saved={!!saved} /></span></div>
    <p className="text-[11px] uppercase tracking-widest text-ink/50 mt-3">{p.brand}</p>
    <h3 className="text-sm mt-0.5">{locale === 'ar' && p.title_ar ? p.title_ar : p.title_en}</h3>
    <p className="text-sm mt-1">{sale && <s className="text-ink/40 me-2">{money(p.price_cents, cur, locale)}</s>}<span className={sale ? 'text-clay font-medium' : ''}>{money(eff, cur, locale)}</span></p>
    {why && why.length > 0 && <p className="text-[11px] text-moss mt-1">{why[0]}</p>}</Link>);
}
