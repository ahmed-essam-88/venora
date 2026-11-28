import { artSvg } from '@/lib/art';
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  return new Response(artSvg(q.get('t') || 'tee', q.get('c') || '#888888', Number(q.get('v') || 0)), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
}
