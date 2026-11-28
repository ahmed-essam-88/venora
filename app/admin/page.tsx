import { all, get } from '@/lib/db';
import { ctx } from '@/lib/page';
import { revenueReport } from '@/lib/shop';
import { money } from '@/lib/i18n';
import { RevenueChart } from '@/components/Charts';
export default async function Admin() {
  const { locale, cur } = await ctx(); const r = await revenueReport(); const m = (c: number) => money(c, cur, locale);
  const n = async (q: string) => (await get<any>(q)).n;
  const cards = [['Paid sales', m(r.gross)], ['Commission earned', m(r.commission)], ['Refunded', m(r.refunded)], ['Awaiting payment', m(r.pending)], ['Orders', await n('SELECT COUNT(*) n FROM orders')], ['Customers', await n(`SELECT COUNT(*) n FROM users WHERE role='customer'`)], ['Vendors pending', await n(`SELECT COUNT(*) n FROM vendors WHERE status='pending'`)], ['Products pending', await n(`SELECT COUNT(*) n FROM products WHERE status='pending'`)], ['Payments to verify', await n(`SELECT COUNT(*) n FROM payments WHERE status='awaiting_verification'`)], ['Open returns', await n(`SELECT COUNT(*) n FROM returns WHERE status IN ('requested','approved','received')`)]];
  const low = await all<any>(`SELECT va.sku, va.stock, p.title_en FROM variants va JOIN products p ON p.id=va.product_id WHERE va.stock<=2 ORDER BY va.stock LIMIT 8`);
  return (<div className="space-y-8"><h1 className="h-serif text-4xl">Overview</h1><div className="grid grid-cols-2 md:grid-cols-5 gap-3">{cards.map(([k, v]) => <div key={k as string} className="card"><p className="text-xs text-ink/60">{k}</p><p className="text-xl h-serif">{v}</p></div>)}</div>
    <section><h2 className="font-medium mb-2">Revenue by day (verified payments only)</h2><RevenueChart data={r.daily} /></section>
    <section><h2 className="font-medium mb-2">Top products by units</h2>{r.top.map((t: any) => <p key={t.title} className="text-sm">{t.title}: {t.units} units, {m(t.revenue)}</p>)}{!r.top.length && <p className="text-sm text-ink/50">No orders yet.</p>}</section>
    <section><h2 className="font-medium mb-2">Low stock</h2>{low.map((l) => <p key={l.sku} className="text-sm">{l.title_en} ({l.sku}): {l.stock}</p>)}</section></div>);
}
