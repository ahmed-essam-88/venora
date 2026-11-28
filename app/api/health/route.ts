import { api } from '@/lib/session';
import { get } from '@/lib/db';
import { ensureReady, isDemo } from '@/lib/boot';
export const GET = api(async () => { await ensureReady(); return { ok: true, demo: isDemo(), products: (await get<any>('SELECT COUNT(*) n FROM products')).n }; });
