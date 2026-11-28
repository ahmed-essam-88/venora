import { all, get } from '@/lib/db';
import { ctx, needRole } from '@/lib/page';
import { revenueReport } from '@/lib/shop';
import { money } from '@/lib/i18n';
import { Act, JsonForm } from '@/components/client';
import { RevenueChart } from '@/components/Charts';
import { ProductForm } from '@/components/ProductForm';
export default async function Vendor() {
  const u = await needRole('vendor', '/vendor'); const { locale, cur } = await ctx();
  const v = await get<any>('SELECT * FROM vendors WHERE user_id=?', u.id);
  if (!v) return <p>No store yet. <a className="underline" href="/sell">Apply</a></p>;
  if (v.status !== 'verified') return <div className="card max-w-lg"><h1 className="h-serif text-2xl">{v.store_name}</h1><p className="mt-2 text-sm">Status: <b>{v.status}</b>. You can publish products once an administrator verifies your store.</p></div>;
  const r = await revenueReport(v.id); const m = (c: number) => money(c, cur, locale);
  const products = await all<any>('SELECT p.*, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image FROM products p WHERE vendor_id=? ORDER BY id DESC', v.id);
  const variants = await all<any>('SELECT va.* FROM variants va JOIN products p ON p.id=va.product_id WHERE p.vendor_id=?', v.id);
  const items = await all<any>(`SELECT oi.*, o.number, o.status ostatus, o.ship_name, o.ship_address, o.ship_city, o.ship_phone, p.status pstatus, p.method FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN payments p ON p.order_id=o.id WHERE oi.vendor_id=? ORDER BY oi.id DESC LIMIT 100`, v.id);
  const rets = await all<any>(`SELECT r.*, oi.title, oi.size, oi.color, o.number FROM returns r JOIN order_items oi ON oi.id=r.order_item_id JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=? ORDER BY r.id DESC`, v.id);
  const cats = await all<any>('SELECT slug,name_en FROM categories WHERE kind!=\'collection\'');
  return (<div className="space-y-12"><div><h1 className="h-serif text-4xl">{v.store_name}</h1><p className="text-sm text-ink/60">Commission: {v.commission_pct ?? Number((await get<any>(`SELECT value FROM settings WHERE key='commission_pct'`)).value)}%</p></div>
    <section className="grid grid-cols-2 md:grid-cols-4 gap-3">{[['Paid sales', m(r.gross)], ['Commission', m(r.commission)], ['Refunded', m(r.refunded)], ['Your payout', m(r.vendor_payout)], ['Awaiting payment', m(r.pending)]].map(([k, val]) => <div key={k} className="card"><p className="text-xs text-ink/60">{k}</p><p className="text-xl h-serif">{val}</p></div>)}</section>
    <RevenueChart data={r.daily} />
    <section><h2 className="h-serif text-2xl mb-3">Orders to process</h2><div className="overflow-x-auto"><table className="w-full text-sm"><tbody>{items.map((i) => (<tr key={i.id} className="border-t border-ink/10"><td className="py-2">{i.number}<br /><span className="text-xs text-ink/50">{i.ship_name}, {i.ship_city}, {i.ship_phone}</span></td><td>{i.title} {i.color}/{i.size} ×{i.qty}</td><td className="text-xs">{i.fulfilment}<br />pay: {i.pstatus.replace('_', ' ')}</td>
      <td className="space-y-1">{i.ostatus === 'placed' && <Act url={`/api/orders/${i.order_id}`} body={{ action: 'confirm' }} label="Confirm" />}
        {i.fulfilment === 'pending' && i.ostatus === 'confirmed' && <JsonForm url="/api/vendor/items" submit="Mark shipped" extra={{ itemId: i.id, status: 'shipped' }} fields={[{ name: 'carrier', label: 'Carrier' }, { name: 'trackingNumber', label: 'Tracking number', required: true }]} />}
        {i.fulfilment === 'shipped' && <Act url="/api/vendor/items" body={{ itemId: i.id, status: 'delivered' }} label="Mark delivered" />}</td></tr>))}</tbody></table></div>{items.length === 0 && <p className="text-sm text-ink/60">No orders yet.</p>}</section>
    <section><h2 className="h-serif text-2xl mb-3">Returns and exchanges</h2>{rets.map((x) => <div key={x.id} className="border-t border-ink/10 py-2 text-sm flex justify-between gap-3"><span>{x.number}: {x.title} {x.color}/{x.size} · {x.kind} · “{x.reason}” · <b>{x.status}</b></span><span className="flex gap-2">
      {x.status === 'requested' && <><Act url="/api/returns" method="PATCH" body={{ id: x.id, status: 'approved' }} label="Approve" /><Act url="/api/returns" method="PATCH" body={{ id: x.id, status: 'rejected' }} label="Reject" /></>}{x.status === 'approved' && <Act url="/api/returns" method="PATCH" body={{ id: x.id, status: 'received' }} label="Mark received (restock)" />}</span></div>)}{rets.length === 0 && <p className="text-sm text-ink/60">None.</p>}</section>
    <section><h2 className="h-serif text-2xl mb-3">Products and inventory</h2><div className="space-y-4">{products.map((p) => <div key={p.id} className="card flex gap-4">{/* eslint-disable-next-line @next/next/no-img-element */}{p.image && <img src={p.image} alt="" className="w-16 h-20 object-cover" />}<div className="flex-1"><p className="font-medium">{p.title_en} <span className="text-xs uppercase bg-sand px-2 py-0.5">{p.status}</span></p>
      <div className="flex flex-wrap gap-3 mt-2">{variants.filter((x) => x.product_id === p.id).map((x) => <JsonForm key={x.id} url="/api/vendor/products" method="PATCH" submit="Set" extra={{ variantId: x.id }} fields={[{ name: 'stock', label: `${x.sku}`, type: 'number', value: String(x.stock), required: true }]} />)}</div></div></div>)}</div></section>
    <section><h2 className="h-serif text-2xl mb-3">Add a product</h2><ProductForm categories={cats} /></section></div>);
}
