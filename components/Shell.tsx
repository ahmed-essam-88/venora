import Link from 'next/link';
import { ShoppingBag, Heart, Sparkles, User } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { all, get } from '@/lib/db';
import { ensureReady, isDemo } from '@/lib/boot';
import { t, type Locale } from '@/lib/i18n';
import { LocaleToggle, LogoutButton } from './client';

export async function Shell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  await ensureReady();
  const d = t(locale); const u = await currentUser();
  const n = u ? (await get<any>('SELECT COALESCE(SUM(qty),0) n FROM cart_items WHERE user_id=?', u.id)).n : 0;
  void all;
  return (<>
    {isDemo() && <div className="bg-clay text-paper text-center text-xs py-2 px-4">{d.demo}</div>}
    <header className="border-b border-ink/10 bg-paper/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-6">
        <Link href="/" className="h-serif text-2xl font-bold tracking-[0.25em]">VENORA</Link>
        <nav className="hidden md:flex gap-5 text-sm">
          <Link href="/shop?audience=women">{d.women}</Link><Link href="/shop?audience=men">{d.men}</Link><Link href="/shop?audience=children">{d.children}</Link>
          <Link href="/shop?sale=1" className="text-clay">{d.sale}</Link><Link href="/assistant" className="inline-flex items-center gap-1"><Sparkles size={14} />{d.assistant}</Link></nav>
        <div className="ms-auto flex items-center gap-4">
          <LocaleToggle locale={locale} />
          <Link href="/wishlist" aria-label={d.wishlist}><Heart size={20} /></Link>
          <Link href="/cart" aria-label={d.cart} className="relative"><ShoppingBag size={20} />{n > 0 && <span className="absolute -top-2 -end-2 bg-clay text-paper text-[10px] rounded-full w-4 h-4 grid place-items-center">{n}</span>}</Link>
          {u ? (<div className="flex items-center gap-3 text-sm"><Link href="/account" className="inline-flex items-center gap-1"><User size={16} />{u.name.split(' ')[0]}</Link><LogoutButton label={d.logout} /></div>)
            : (<Link href="/login" className="text-sm font-medium">{d.login}</Link>)}
        </div></div>
      {u && (<div className="border-t border-ink/10 text-xs"><div className="max-w-7xl mx-auto px-4 h-8 flex gap-5 items-center text-ink/70">
        <Link href="/orders">{d.orders}</Link>{u.role === 'vendor' && <Link href="/vendor">{d.vendor}</Link>}{u.role === 'admin' && <Link href="/admin">{d.admin}</Link>}{u.role === 'customer' && <Link href="/sell">{d.sell}</Link>}</div></div>)}
    </header>
    <main className="max-w-7xl mx-auto px-4 py-8 min-h-[70vh]">{children}</main>
    <footer className="border-t border-ink/10 mt-16 py-10 text-center text-xs text-ink/60 space-y-1"><p className="h-serif text-lg tracking-[0.3em] text-ink">VENORA</p><p>Open source marketplace. Product images in the demo catalogue are illustrations.</p></footer>
  </>);
}
