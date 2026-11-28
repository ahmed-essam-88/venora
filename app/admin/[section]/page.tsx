import { notFound } from 'next/navigation';
import { all } from '@/lib/db';
import { ctx } from '@/lib/page';
import { money } from '@/lib/i18n';
import { Act, JsonForm } from '@/components/client';
const T = ({ head, children }: { head: string[]; children: React.ReactNode }) => <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-start text-xs uppercase text-ink/50">{head.map((h) => <th key={h} className="text-start py-2 pe-3">{h}</th>)}</tr></thead><tbody className="[&_td]:py-2 [&_td]:pe-3 [&_tr]:border-t [&_tr]:border-ink/10 align-top">{children}</tbody></table></div>;
export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params; const { locale } = await ctx();
  switch (section) {
    case 'orders': {
      const rows = await all<any>('SELECT o.*, p.method, p.status pstatus, p.reference FROM orders o JOIN payments p ON p.order_id=o.id ORDER BY o.id DESC LIMIT 200');
      return (<div><h1 className="h-serif text-3xl mb-4">Orders</h1><T head={['Order', 'Customer ship-to', 'Total', 'Status', 'Payment', 'Actions']}>{rows.map((o) => (<tr key={o.id}><td><a className="underline" href={`/orders/${o.id}`}>{o.number}</a></td><td>{o.ship_name}, {o.ship_city}</td><td>{money(o.total_cents, o.currency, locale)}</td><td>{o.status}</td>
        <td>{o.method.replace('_', ' ')}: <b>{o.pstatus.replace('_', ' ')}</b>{o.reference && <><br />ref: {o.reference}</>}</td><td className="space-y-1">
          {o.status === 'placed' && <Act url={`/api/orders/${o.id}`} body={{ action: 'confirm' }} label="Confirm" />}
          {o.pstatus === 'awaiting_verification' && <><Act url={`/api/orders/${o.id}`} body={{ action: 'verify-payment' }} label="Verify received" confirm="Confirm the money arrived in your bank account?" /><Act url={`/api/orders/${o.id}`} body={{ action: 'reject-payment' }} label="Reject ref" /></>}
          {o.method === 'cod' && o.pstatus === 'pending' && o.status !== 'cancelled' && <Act url={`/api/orders/${o.id}`} body={{ action: 'mark-cod-paid' }} label="Cash collected" confirm="Mark cash as collected?" />}
          {['placed', 'confirmed'].includes(o.status) && <Act url={`/api/orders/${o.id}`} body={{ action: 'cancel' }} label="Cancel" confirm="Cancel order? Paid orders are marked refunded and you must send the money back yourself." />}</td></tr>))}</T></div>);
    }
    case 'vendors': {
      const rows = await all<any>('SELECT v.*, u.email FROM vendors v JOIN users u ON u.id=v.user_id ORDER BY v.id DESC');
      return (<div><h1 className="h-serif text-3xl mb-4">Vendors</h1><T head={['Store', 'Verification info (submitted)', 'Status', 'Commission %', 'Actions']}>{rows.map((v) => (<tr key={v.id}><td>{v.store_name}<br /><span className="text-xs text-ink/50">{v.email}</span></td><td className="max-w-xs whitespace-pre-line text-xs">{v.verification_info}</td><td>{v.status}</td>
        <td><JsonForm url="/api/admin/vendors" method="PATCH" submit="Set" extra={{ id: v.id }} fields={[{ name: 'commission_pct', label: '', type: 'number', value: v.commission_pct == null ? '' : String(v.commission_pct) }]} /></td>
        <td className="space-y-1">{v.status !== 'verified' && <Act url="/api/admin/vendors" method="PATCH" body={{ id: v.id, status: 'verified' }} label="Verify" confirm="Mark this vendor verified after reviewing their documents?" />}{v.status !== 'rejected' && <Act url="/api/admin/vendors" method="PATCH" body={{ id: v.id, status: 'rejected' }} label="Reject" />}{v.status === 'verified' && <Act url="/api/admin/vendors" method="PATCH" body={{ id: v.id, status: 'suspended' }} label="Suspend" />}</td></tr>))}</T></div>);
    }
    case 'products': {
      const rows = await all<any>('SELECT p.*, v.store_name FROM products p JOIN vendors v ON v.id=p.vendor_id ORDER BY (p.status=\'pending\') DESC, p.id DESC');
      return (<div><h1 className="h-serif text-3xl mb-4">Product moderation</h1><T head={['Product', 'Store', 'Price', 'Status', 'Actions']}>{rows.map((p) => (<tr key={p.id}><td><a className="underline" href={`/product/${p.slug}`}>{p.title_en}</a></td><td>{p.store_name}</td><td>{money(p.price_cents, 'EGP', locale)}</td><td>{p.status}</td>
        <td className="space-y-1">{p.status !== 'published' && <Act url="/api/admin/products" method="PATCH" body={{ id: p.id, status: 'published' }} label="Publish" />}{p.status === 'pending' && <Act url="/api/admin/products" method="PATCH" body={{ id: p.id, status: 'rejected' }} label="Reject" />}{p.status === 'published' && <Act url="/api/admin/products" method="PATCH" body={{ id: p.id, status: 'archived' }} label="Archive" />}</td></tr>))}</T></div>);
    }
    case 'users': {
      const rows = await all<any>('SELECT id,email,name,role,disabled,created_at FROM users ORDER BY id DESC LIMIT 300');
      return (<div><h1 className="h-serif text-3xl mb-4">Users</h1><T head={['User', 'Role', 'Joined', 'Actions']}>{rows.map((u) => (<tr key={u.id}><td>{u.name}<br /><span className="text-xs text-ink/50">{u.email}</span></td><td>{u.role}{u.disabled ? ' (disabled)' : ''}</td><td>{u.created_at.slice(0, 10)}</td>
        <td className="flex gap-2 flex-wrap">{u.role !== 'admin' && <Act url="/api/admin/users" method="PATCH" body={{ id: u.id, role: 'admin' }} label="Make admin" confirm="Give this user full administrator access?" />}{u.role === 'admin' && <Act url="/api/admin/users" method="PATCH" body={{ id: u.id, role: 'customer' }} label="Remove admin" />}<Act url="/api/admin/users" method="PATCH" body={{ id: u.id, disabled: !u.disabled }} label={u.disabled ? 'Enable' : 'Disable'} /></td></tr>))}</T></div>);
    }
    case 'returns': {
      const rows = await all<any>(`SELECT r.*, oi.title, oi.unit_cents, oi.qty, o.number, u.email FROM returns r JOIN order_items oi ON oi.id=r.order_item_id JOIN orders o ON o.id=oi.order_id JOIN users u ON u.id=r.user_id ORDER BY r.id DESC`);
      return (<div><h1 className="h-serif text-3xl mb-4">Returns and refunds</h1><p className="text-xs text-ink/60 mb-3">&quot;Refunded&quot; records that you sent the money back (bank transfer or cash). The app does not move money.</p><T head={['Order', 'Item', 'Reason', 'Status', 'Actions']}>{rows.map((r) => (<tr key={r.id}><td>{r.number}<br /><span className="text-xs">{r.email}</span></td><td>{r.title} ({money(r.unit_cents * r.qty, 'EGP', locale)})</td><td>{r.kind}: {r.reason}</td><td>{r.status}</td>
        <td className="space-y-1">{r.status === 'requested' && <><Act url="/api/returns" method="PATCH" body={{ id: r.id, status: 'approved' }} label="Approve" /><Act url="/api/returns" method="PATCH" body={{ id: r.id, status: 'rejected' }} label="Reject" /></>}{r.status === 'approved' && <Act url="/api/returns" method="PATCH" body={{ id: r.id, status: 'received' }} label="Received" />}{r.status === 'received' && <Act url="/api/returns" method="PATCH" body={{ id: r.id, status: 'refunded' }} label="Record refund sent" confirm="Confirm you have sent the refund to the customer?" />}</td></tr>))}</T></div>);
    }
    case 'categories': {
      const rows = await all<any>('SELECT * FROM categories');
      return (<div className="space-y-6"><h1 className="h-serif text-3xl">Categories</h1><T head={['Slug', 'English', 'Arabic', 'Audience', 'Kind']}>{rows.map((c) => <tr key={c.id}><td>{c.slug}</td><td>{c.name_en}</td><td>{c.name_ar}</td><td>{c.audience}</td><td>{c.kind}</td></tr>)}</T>
        <div className="max-w-sm"><JsonForm url="/api/admin/categories" submit="Add category" fields={[{ name: 'slug', label: 'Slug (a-z, 0-9, -)', required: true }, { name: 'name_en', label: 'English name', required: true }, { name: 'name_ar', label: 'Arabic name', required: true }, { name: 'audience', label: 'Audience', type: 'select', options: ['men', 'women', 'children', 'all'] }, { name: 'kind', label: 'Kind', type: 'select', options: ['clothing', 'shoes', 'accessories', 'collection'] }]} /></div></div>);
    }
    case 'discounts': {
      const rows = await all<any>('SELECT * FROM discounts ORDER BY id DESC');
      return (<div className="space-y-6"><h1 className="h-serif text-3xl">Discount codes</h1><T head={['Code', 'Value', 'Used', 'Expires', 'Active']}>{rows.map((c) => <tr key={c.id}><td>{c.code}</td><td>{c.kind === 'percent' ? c.value + '%' : money(c.value, 'EGP', locale)}</td><td>{c.used}{c.max_uses ? '/' + c.max_uses : ''}</td><td>{c.expires_at || '-'}</td><td><Act url="/api/admin/discounts" method="PATCH" body={{ id: c.id, active: !c.active }} label={c.active ? 'Disable' : 'Enable'} /></td></tr>)}</T>
        <div className="max-w-sm"><JsonForm url="/api/admin/discounts" submit="Create code" fields={[{ name: 'code', label: 'Code', required: true }, { name: 'kind', label: 'Type', type: 'select', options: ['percent', 'fixed'] }, { name: 'value', label: 'Value (percent, or amount in currency)', type: 'number', required: true }, { name: 'minSubtotal', label: 'Minimum subtotal', type: 'number' }, { name: 'maxUses', label: 'Max uses', type: 'number' }]} /></div></div>);
    }
    case 'settings': {
      const s = Object.fromEntries((await all<any>('SELECT * FROM settings')).map((r) => [r.key, r.value]));
      const f = (name: string, label: string, type: any = 'text') => ({ name, label, type, value: s[name] ?? '' });
      return (<div className="max-w-lg space-y-4"><h1 className="h-serif text-3xl">Settings</h1><p className="text-sm text-ink/60">All revenue goes to the bank account and business details you enter here. Money values are in cents (6000 = 60.00).</p>
        <JsonForm url="/api/admin/settings" method="PUT" submit="Save settings" done="Saved" fields={[f('business_name', 'Business name'), f('business_details', 'Legal details and address (printed on invoices)', 'textarea'), f('bank_instructions', 'Bank transfer instructions shown to customers (bank, holder, IBAN)', 'textarea'), f('currency', 'Currency code (e.g. EGP)'), f('commission_pct', 'Default vendor commission %'), f('shipping_flat_cents', 'Flat shipping fee (cents)'), f('free_shipping_over_cents', 'Free shipping over (cents)'), f('cod_enabled', 'Cash on delivery enabled (1 or 0)'), f('bank_enabled', 'Bank transfer enabled (1 or 0)')]} /></div>);
    }
    case 'audit': {
      const rows = await all<any>('SELECT a.*, u.email FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 200');
      return (<div><h1 className="h-serif text-3xl mb-4">Audit log</h1><T head={['When', 'Actor', 'Action', 'Entity', 'Detail']}>{rows.map((a) => <tr key={a.id}><td className="whitespace-nowrap">{a.created_at}</td><td>{a.email || 'system'}</td><td>{a.action}</td><td>{a.entity} {a.entity_id}</td><td className="text-xs">{a.detail}</td></tr>)}</T></div>);
    }
  }
  notFound();
}
