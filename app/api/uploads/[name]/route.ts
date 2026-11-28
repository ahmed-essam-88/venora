import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from '@/lib/db';
const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export async function GET(_: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  if (!/^[a-f0-9]{24}\.(jpg|png|webp)$/.test(name)) return new Response('Not found', { status: 404 });
  const f = path.join(DATA_DIR, 'uploads', name); if (!fs.existsSync(f)) return new Response('Not found', { status: 404 });
  return new Response(fs.readFileSync(f), { headers: { 'content-type': MIME[name.split('.')[1]], 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
}
