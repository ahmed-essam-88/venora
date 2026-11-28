import { redirect } from 'next/navigation';
import { ctx, needUser } from '@/lib/page';
import { quote } from '@/lib/shop';
import { money } from '@/lib/i18n';
import { setting } from '@/lib/db';
import { JsonForm } from '@/components/client';
export default async function Checkout({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await needUser('/checkout'); const { locale, d, cur } = await ctx(); const sp = await searchParams;
  let q; try { q = await quote(u.id, sp.code); } catch { q = await quote(u.id); }
  if (!q.lines.length) redirect('/cart');
  const methods = [await setting('cod_enabled', '1') === '1' && 'cod', await setting('bank_enabled', '1') === '1' && 'bank_transfer'].filter(Boolean) as string[];
  return (<div className="grid md:grid-cols-[1fr_340px] gap-10 max-w-5xl mx-auto"><div><h1 className="h-serif text-4xl mb-6">{d.checkout}</h1>
    <JsonForm url="/api/checkout" submit={`${d.checkout} · ${money(q.total, cur, locale)}`} extra={{ code: sp.code || null }} transform={(b) => b}
      fields={[{ name: 'name', label: d.name, required: true, value: u.name }, { name: 'phone', label: 'Phone', required: true }, { name: 'address', label: 'Address', required: true }, { name: 'city', label: 'City', required: true }, { name: 'country', label: 'Country', required: true, value: 'Egypt' },
        { name: 'method', label: 'Payment method', type: 'select', options: methods }]} next="/orders?placed=1" />
    <p className="text-xs text-ink/60 mt-4">Payment methods: cash on delivery, or manual bank transfer (you submit the transfer reference and the store owner verifies it). No card is taken on this site and no payment is ever marked paid automatically.</p></div>
    <aside className="card h-fit text-sm space-y-2">{q.lines.map((l: any) => <div key={l.variant_id} className="flex justify-between"><span>{l.title_en} × {l.qty}</span><span>{money(l.line_cents, cur, locale)}</span></div>)}
      <hr /><div className="flex justify-between"><span>{d.shipping}</span><span>{q.shipping ? money(q.shipping, cur, locale) : d.free}</span></div>{q.discount > 0 && <div className="flex justify-between text-moss"><span>{d.discount}</span><span>-{money(q.discount, cur, locale)}</span></div>}
      <div className="flex justify-between font-semibold"><span>{d.total}</span><span>{money(q.total, cur, locale)}</span></div></aside></div>);
}
