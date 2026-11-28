import Link from 'next/link';
import { all } from '@/lib/db';
import { ctx, needUser } from '@/lib/page';
import { money } from '@/lib/i18n';
export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await needUser('/orders'); const { locale, d } = await ctx(); const sp = await searchParams;
  const rows = await all<any>('SELECT o.*, p.method, p.status pstatus FROM orders o JOIN payments p ON p.order_id=o.id WHERE o.user_id=? ORDER BY o.id DESC', u.id);
  return (<div className="max-w-3xl mx-auto"><h1 className="h-serif text-4xl mb-6">{d.orders}</h1>
    {sp.placed && <p className="bg-moss text-paper p-3 text-sm mb-4">Order received. Payment is NOT marked paid until it is verified. Open the order for payment instructions.</p>}
    {rows.length === 0 && <p>{d.empty}</p>}
    <div className="divide-y divide-ink/10">{rows.map((o) => <Link key={o.id} href={`/orders/${o.id}`} className="flex justify-between py-4 hover:bg-sand/50 px-2"><div><p className="font-medium">{o.number}</p><p className="text-xs text-ink/60">{o.created_at.slice(0, 16)} · {o.method.replace('_', ' ')} · payment {o.pstatus.replace('_', ' ')}</p></div><div className="text-end"><p>{money(o.total_cents, o.currency, locale)}</p><p className="text-xs uppercase tracking-widest">{o.status}</p></div></Link>)}</div></div>);
}
