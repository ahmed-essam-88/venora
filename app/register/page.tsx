import Link from 'next/link';
import { ctx } from '@/lib/page';
import { JsonForm } from '@/components/client';
export default async function Register() {
  const { d, locale } = await ctx();
  return (<div className="max-w-sm mx-auto"><h1 className="h-serif text-4xl mb-6">{d.register}</h1>
    <JsonForm url="/api/auth/register" submit={d.register} next="/" extra={{ locale }} fields={[{ name: 'name', label: d.name, required: true }, { name: 'email', label: d.email, type: 'email', required: true }, { name: 'password', label: d.password + ' (8+ chars, letters and numbers)', type: 'password', required: true }]} />
    <p className="text-sm mt-4"><Link href="/login" className="underline">{d.login}</Link></p></div>);
}
