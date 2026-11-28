import { get } from '@/lib/db';
import { ctx, needUser } from '@/lib/page';
import { JsonForm } from '@/components/client';
export default async function Account() {
  const u = await needUser('/account'); const { d } = await ctx();
  const prefs = JSON.parse((await get<any>('SELECT prefs FROM users WHERE id=?', u.id)).prefs);
  return (<div className="max-w-md mx-auto space-y-6"><h1 className="h-serif text-4xl">{u.name}</h1><p className="text-sm text-ink/60">{u.email} · role: {u.role}</p>
    <section className="card"><h2 className="font-medium mb-3">Style preferences</h2><p className="text-xs text-ink/60 mb-3">Used only to rank product recommendations (clothing taste and colours). Comma separated.</p>
      <JsonForm url="/api/me" method="PATCH" submit="Save" done="Saved" transform={(b) => ({ audiences: String(b.audiences || '').split(',').map((s) => s.trim()).filter((s) => ['men', 'women', 'children'].includes(s)), colors: String(b.colors || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) })}
        fields={[{ name: 'audiences', label: 'Shop for (men, women, children)', value: (prefs.audiences || []).join(', ') }, { name: 'colors', label: 'Favourite colours', value: (prefs.colors || []).join(', ') }]} /></section><p className="text-xs">{d.wishlist}, {d.orders}</p></div>);
}
