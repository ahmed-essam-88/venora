import { notFound } from 'next/navigation';
import { all, get, setting } from '@/lib/db';
import { ctx, needUser } from '@/lib/page';
import { money } from '@/lib/i18n';
import { Act, JsonForm } from '@/components/client';
export default async function Order({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const u = await needUser('/orders/' + id); const { locale, cur } = await ctx();
  const o = await get<any>('SELECT * FROM orders WHERE id=?', Number(id)); if (!o || (o.user_id !== u.id && u.role !== 'admin')) notFound();
  const items = await all<any>('SELECT oi.*, v.store_name, (SELECT status FROM returns r WHERE r.order_item_id=oi.id ORDER BY r.id DESC LIMIT 1) rstatus FROM order_items oi JOIN vendors v ON v.id=oi.vendor_id WHERE order_id=?', o.id);
  const p = await get<any>('SELECT * FROM payments WHERE order_id=?', o.id);
  const steps = ['placed', 'confirmed', 'shipped', 'delivered']; const at = steps.indexOf(o.status);
  const mine = o.user_id === u.id;
  return (<div className="max-w-3xl mx-auto space-y-8"><div><h1 className="h-serif text-3xl">{o.number}</h1><p className="text-sm text-ink/60">{o.created_at}</p></div>
    {o.status === 'cancelled' ? <p className="bg-red-50 text-red-800 p-3 text-sm">Cancelled</p> : <ol className="flex">{steps.map((s, i) => <li key={s} className={`flex-1 text-center text-xs uppercase tracking-widest py-2 border-b-4 ${i <= at ? 'border-ink' : 'border-ink/10 text-ink/40'}`}>{s}</li>)}</ol>}
    {o.tracking_number && <p className="text-sm">Tracking ({o.tracking_carrier || 'carrier'}): <b>{o.tracking_number}</b> <span className="text-ink/50">(entered by the seller)</span></p>}
    <section className="card"><h2 className="font-medium mb-2">Payment: {p.method.replace('_', ' ')} · <span className="uppercase text-xs">{p.status.replace('_', ' ')}</span></h2>
      {p.method === 'cod' && <p className="text-sm">Pay {money(o.total_cents, o.currency, locale)} in cash on delivery. The store marks it paid after collecting.</p>}
      {p.method === 'bank_transfer' && <div className="text-sm space-y-3"><p className="whitespace-pre-line">{await setting('bank_instructions')}</p><p>Amount: <b>{money(o.total_cents, o.currency, locale)}</b>. Use <b>{o.number}</b> as the transfer note.</p>
        {mine && ['pending', 'awaiting_verification'].includes(p.status) && <JsonForm url={`/api/orders/${o.id}`} extra={{ action: 'reference' }} submit="Submit transfer reference" fields={[{ name: 'reference', label: 'Bank transfer reference', required: true, value: p.reference || '' }]} />}
        {p.status === 'awaiting_verification' && <p className="text-clay">Waiting for the store owner to verify reference {p.reference}.</p>}</div>}</section>
    <section><h2 className="font-medium mb-2">Items</h2><div className="divide-y divide-ink/10">{items.map((i) => <div key={i.id} className="py-3 text-sm flex justify-between gap-4"><div><p>{i.title} × {i.qty}</p><p className="text-xs text-ink/60">{i.color}/{i.size} · {i.store_name} · {i.fulfilment}{i.rstatus ? ` · return ${i.rstatus}` : ''}</p>
      {mine && i.fulfilment === 'delivered' && !i.rstatus && <div className="mt-2 max-w-xs"><JsonForm url="/api/returns" submit="Request return" extra={{ orderItemId: i.id, kind: 'return' }} fields={[{ name: 'reason', label: 'Reason', required: true }]} /></div>}</div><span>{money(i.unit_cents * i.qty, o.currency, locale)}</span></div>)}</div></section>
    <dl className="text-sm ms-auto max-w-xs space-y-1"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal_cents, cur, locale)}</dd></div><div className="flex justify-between"><dt>Discount</dt><dd>-{money(o.discount_cents, cur, locale)}</dd></div><div className="flex justify-between"><dt>Shipping</dt><dd>{money(o.shipping_cents, cur, locale)}</dd></div><div className="flex justify-between font-semibold"><dt>Total</dt><dd>{money(o.total_cents, cur, locale)}</dd></div></dl>
    <p className="text-sm">Ship to: {o.ship_name}, {o.ship_address}, {o.ship_city}, {o.ship_country}</p>
    <div className="flex gap-3"><a className="btn-ghost" href={`/api/invoice/${o.id}`} target="_blank">Invoice (PDF)</a>
      {(['placed', 'confirmed'].includes(o.status) && (u.role === 'admin' || (mine && p.status !== 'paid'))) && <Act url={`/api/orders/${o.id}`} body={{ action: 'cancel' }} label="Cancel order" confirm="Cancel this order?" />}</div></div>);
}
