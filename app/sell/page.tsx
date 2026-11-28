import { redirect } from 'next/navigation';
import { get } from '@/lib/db';
import { ctx, needUser } from '@/lib/page';
import { JsonForm } from '@/components/client';
export default async function Sell() {
  const u = await needUser('/sell'); const { d } = await ctx();
  const v = await get<any>('SELECT * FROM vendors WHERE user_id=?', u.id); if (v?.status === 'verified') redirect('/vendor');
  return (<div className="max-w-lg mx-auto"><h1 className="h-serif text-4xl mb-2">{d.sell}</h1>
    {v ? <p className="card">Your application for <b>{v.store_name}</b> is <b>{v.status}</b>. An administrator reviews it manually. VENORA never marks a vendor verified automatically.</p> : <>
      <p className="text-sm text-ink/70 mb-6">Apply to open a store. Submit business details (legal name, registration or tax number, links to your brand pages). An administrator reviews them before you can publish products.</p>
      <JsonForm url="/api/vendor/register" submit="Submit application" next="/sell" fields={[{ name: 'storeName', label: 'Store name', required: true }, { name: 'description', label: 'About your brand', type: 'textarea', required: true }, { name: 'phone', label: 'Contact phone' }, { name: 'verification', label: 'Verification information', type: 'textarea', required: true }]} /></>}</div>);
}
