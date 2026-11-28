import Link from 'next/link';
import { needRole } from '@/lib/page';
const S = ['overview', 'orders', 'vendors', 'products', 'users', 'returns', 'categories', 'discounts', 'settings', 'audit'];
export default async function L({ children }: { children: React.ReactNode }) {
  await needRole('admin', '/admin');
  return (<div className="grid md:grid-cols-[180px_1fr] gap-8"><nav className="flex md:flex-col gap-3 text-sm flex-wrap">{S.map((s) => <Link key={s} href={s === 'overview' ? '/admin' : `/admin/${s}`} className="capitalize hover:underline">{s}</Link>)}</nav><div className="min-w-0">{children}</div></div>);
}
