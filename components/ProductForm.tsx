'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { call } from './client';
export function ProductForm({ categories }: { categories: { slug: string; name_en: string }[] }) {
  const router = useRouter(); const [images, setImages] = useState<string[]>([]); const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);
  const [desc, setDesc] = useState(''); const [aiMsg, setAiMsg] = useState('');
  async function upload(files: FileList | null) {
    if (!files) return; setErr('');
    for (const f of Array.from(files)) { const fd = new FormData(); fd.append('file', f); const r = await fetch('/api/vendor/upload', { method: 'POST', body: fd }); const j = await r.json(); if (!r.ok) return setErr(j.error); setImages((x) => [...x, j.url]); }
  }
  return (<form className="space-y-3 text-sm" onSubmit={async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setOk(''); const fd = new FormData(e.currentTarget); const g = (k: string) => String(fd.get(k) || '');
    try {
      const variants = g('variants').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [size, color, colorHex, stock] = l.split(',').map((s) => s.trim()); return { size, color, colorHex, stock: Number(stock) }; });
      await call('/api/vendor/products', 'POST', { title_en: g('title_en'), title_ar: g('title_ar'), description_en: desc, brand: g('brand'), categorySlug: g('cat'), material: g('material'), care: g('care'), price: Number(g('price')), salePrice: g('sale') ? Number(g('sale')) : null, images, variants });
      setOk('Submitted. An administrator must approve it before it is public.'); setImages([]); setDesc(''); router.refresh(); (e.target as HTMLFormElement).reset();
    } catch (x: any) { setErr(x.message); } setBusy(false);
  }}>
    <div className="grid md:grid-cols-2 gap-3"><input name="title_en" required placeholder="Title (English)" className="input" /><input name="title_ar" placeholder="العنوان (عربي)" className="input" />
      <input name="brand" required placeholder="Brand" className="input" /><select name="cat" className="input">{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name_en}</option>)}</select>
      <input name="price" type="number" step="any" required placeholder="Price" className="input" /><input name="sale" type="number" step="any" placeholder="Sale price (optional)" className="input" />
      <input name="material" placeholder="Material" className="input" /><input name="care" placeholder="Care instructions" className="input" /></div>
    <textarea value={desc} onChange={(e) => setDesc(e.target.value)} required rows={3} placeholder="Description" className="input" />
    <div><button type="button" className="btn-ghost" onClick={async () => { setAiMsg('…'); try { const r = await call('/api/assistant', 'POST', { mode: 'describe', message: (desc || 'write a description') + ' | title: ' + ((document.getElementsByName('title_en')[0] as HTMLInputElement)?.value || '') + ' | material: ' + ((document.getElementsByName('material')[0] as HTMLInputElement)?.value || '') }); setDesc(r.text); setAiMsg(''); } catch (x: any) { setAiMsg(x.message); } }}>Generate description with local AI</button> <span className="text-xs text-ink/60">{aiMsg || 'Needs Ollama running; otherwise it reports unavailable.'}</span></div>
    <textarea name="variants" required rows={4} className="input font-mono" placeholder={'One variant per line: size,color,#hex,stock\nM,Navy,#1f2f4d,10\nL,Navy,#1f2f4d,6'} />
    <div><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => upload(e.target.files)} /><div className="flex gap-2 mt-2">{images.map((u) => (/* eslint-disable-next-line @next/next/no-img-element */<img key={u} src={u} alt="" className="w-16 h-20 object-cover" />))}</div>
      <p className="text-xs text-ink/50">If you upload no photo the product has no image: use real photos.</p></div>
    {err && <p role="alert" className="text-red-700">{err}</p>}{ok && <p className="text-moss">{ok}</p>}<button className="btn" disabled={busy}>Submit for review</button></form>);
}
