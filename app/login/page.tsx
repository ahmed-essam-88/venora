import Link from 'next/link';
import { ctx } from '@/lib/page';
import { JsonForm } from '@/components/client';
import { isDemo } from '@/lib/boot';
export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { d } = await ctx(); const sp = await searchParams; const next = sp.next?.startsWith('/') ? sp.next : '/';
  return (<div className="max-w-sm mx-auto"><h1 className="h-serif text-4xl mb-6">{d.login}</h1>
    <JsonForm url="/api/auth/login" submit={d.login} next={next} fields={[{ name: 'email', label: d.email, type: 'email', required: true }, { name: 'password', label: d.password, type: 'password', required: true }]} />
    <p className="text-sm mt-4"><Link href="/register" className="underline">{d.register}</Link></p>
    {isDemo() && <p className="text-xs bg-sand p-3 mt-6">Demo accounts (password <code>Demo12345</code>): customer@venora.demo, vendor1@venora.demo. Demo data resets.</p>}</div>);
}
