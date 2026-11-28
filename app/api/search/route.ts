import { api } from '@/lib/session';
import { searchProducts } from '@/lib/assist';
export const GET = api(async (req) => searchProducts(new URL(req.url).searchParams.get('q') || ''));
