'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ? j.error + (j.issues ? ': ' + j.issues.join(', ') : '') + (j.detail ? ' ' + j.detail : '') : 'Request failed');
  return j;
}

/** Button that calls an API and refreshes the page. */
export function Act({ url, method = 'POST', body, label, confirm: c, className = 'btn-ghost', next }: { url: string; method?: string; body?: unknown; label: string; confirm?: string; className?: string; next?: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  return (<span className="inline-flex flex-col">
    <button className={className} disabled={busy} onClick={async () => { if (c && !window.confirm(c)) return; setBusy(true); setErr(''); try { await call(url, method, body); next ? router.push(next) : router.refresh(); } catch (e: any) { setErr(e.message); } setBusy(false); }}>{label}</button>
    {err && <span role="alert" className="text-xs text-red-700 mt-1 max-w-xs">{err}</span>}</span>);
}

export type Field = { name: string; label: string; type?: 'text' | 'number' | 'password' | 'email' | 'textarea' | 'select' | 'checkbox'; options?: string[]; required?: boolean; placeholder?: string; value?: string };
/** Generic form: posts JSON; number fields are converted. extra = fixed body fields. */
export function JsonForm({ url, method = 'POST', fields, submit, extra, next, transform, done }: { url: string; method?: string; fields: Field[]; submit: string; extra?: Record<string, unknown>; next?: string; transform?: (v: Record<string, any>) => Record<string, any>; done?: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  return (<form className="space-y-3" onSubmit={async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setOk('');
    const fd = new FormData(e.currentTarget); let body: Record<string, any> = { ...extra };
    for (const f of fields) { const v = fd.get(f.name); if (f.type === 'checkbox') body[f.name] = v === 'on'; else if (f.type === 'number') { if (v !== '' && v != null) body[f.name] = Number(v); } else if (v !== null && v !== '') body[f.name] = String(v); }
    if (transform) body = transform(body);
    try { await call(url, method, body); if (done) setOk(done); if (next) { router.push(next); router.refresh(); } else router.refresh(); } catch (er: any) { setErr(er.message); } setBusy(false);
  }}>
    {fields.map((f) => (<label key={f.name} className="block text-sm"><span className="block mb-1 text-ink/70">{f.label}</span>
      {f.type === 'textarea' ? <textarea name={f.name} required={f.required} className="input" rows={3} placeholder={f.placeholder} defaultValue={f.value} />
        : f.type === 'select' ? <select name={f.name} className="input" defaultValue={f.value}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
        : f.type === 'checkbox' ? <input type="checkbox" name={f.name} defaultChecked={f.value === '1'} />
        : <input name={f.name} type={f.type || 'text'} required={f.required} className="input" placeholder={f.placeholder} defaultValue={f.value} step={f.type === 'number' ? 'any' : undefined} autoComplete={f.type === 'password' ? 'current-password' : undefined} />}</label>))}
    {err && <p role="alert" className="text-sm text-red-700">{err}</p>}{ok && <p className="text-sm text-moss">{ok}</p>}
    <button className="btn" disabled={busy}>{busy ? '…' : submit}</button></form>);
}

export function LocaleToggle({ locale }: { locale: 'en' | 'ar' }) {
  const router = useRouter();
  return <button className="text-sm underline-offset-4 hover:underline" aria-label="Language" onClick={() => { document.cookie = `venora_locale=${locale === 'en' ? 'ar' : 'en'}; path=/; max-age=31536000; samesite=lax`; router.refresh(); }}>{locale === 'en' ? 'العربية' : 'English'}</button>;
}
export function LogoutButton({ label }: { label: string }) {
  const router = useRouter();
  return <button className="text-sm hover:underline" onClick={async () => { await call('/api/auth/logout', 'POST'); router.push('/'); router.refresh(); }}>{label}</button>;
}

export function WishlistButton({ productId, saved }: { productId: number; saved: boolean }) {
  const router = useRouter(); const [s, setS] = useState(saved);
  return <button aria-label="Wishlist" aria-pressed={s} className="text-xl leading-none" onClick={async (e) => { e.preventDefault(); try { const r = await call('/api/wishlist', 'POST', { productId }); setS(r.saved); router.refresh(); } catch { router.push('/login'); } }}>{s ? '♥' : '♡'}</button>;
}

export type Variant = { id: number; size: string; color: string; color_hex: string; stock: number };
export function BuyBox({ variants, labels, price }: { variants: Variant[]; labels: { size: string; color: string; add: string; out: string; left: string }; price: string }) {
  const router = useRouter();
  const colors = [...new Map(variants.map((v) => [v.color, v.color_hex])).entries()];
  const [color, setColor] = useState(colors[0][0]); const [size, setSize] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const sizes = variants.filter((v) => v.color === color);
  const sel = sizes.find((v) => v.size === size);
  return (<div className="space-y-5">
    <div><p className="text-sm mb-2">{labels.color}: <b>{color}</b></p><div className="flex gap-2">{colors.map(([c, h]) => <button key={c} aria-label={c} title={c} onClick={() => { setColor(c); setSize(''); }} className={`w-9 h-9 rounded-full border-2 ${c === color ? 'border-ink' : 'border-transparent ring-1 ring-ink/20'}`} style={{ background: h }} />)}</div></div>
    <div><p className="text-sm mb-2">{labels.size}</p><div className="flex flex-wrap gap-2">{sizes.map((v) => <button key={v.id} disabled={v.stock === 0} onClick={() => setSize(v.size)} className={`min-w-12 px-3 py-2 border text-sm ${v.size === size ? 'bg-ink text-paper border-ink' : 'border-ink/30'} ${v.stock === 0 ? 'opacity-30 line-through' : ''}`}>{v.size}</button>)}</div>
      {sel && <p className="text-xs mt-2 text-ink/60">{sel.stock <= 5 ? `${sel.stock} ${labels.left}` : ''}</p>}</div>
    <button className="btn w-full py-3" disabled={!sel || busy} onClick={async () => { setBusy(true); setMsg(''); try { await call('/api/cart', 'POST', { variantId: sel!.id, qty: 1 }); setMsg('✓'); router.refresh(); } catch (e: any) { if (/Sign in/.test(e.message)) router.push('/login?next=' + encodeURIComponent(location.pathname)); else setMsg(e.message); } setBusy(false); }}>{sel ? `${labels.add} · ${price}` : labels.size}</button>
    {msg && <p role="status" className="text-sm">{msg}</p>}</div>);
}

export function QtyControl({ variantId, qty }: { variantId: number; qty: number }) {
  const router = useRouter(); const [err, setErr] = useState('');
  const set = async (q: number) => { try { await call('/api/cart', 'PATCH', { variantId, qty: q }); router.refresh(); } catch (e: any) { setErr(e.message); } };
  return <div><div className="inline-flex border border-ink/30 items-center"><button className="px-3 py-1" aria-label="-" onClick={() => set(qty - 1)}>−</button><span className="px-3 text-sm">{qty}</span><button className="px-3 py-1" aria-label="+" onClick={() => set(qty + 1)}>+</button></div>{err && <p className="text-xs text-red-700">{err}</p>}</div>;
}
