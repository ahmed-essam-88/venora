import { api, requireRole } from '@/lib/session';
import { all } from '@/lib/db';
export const GET = api(async () => { await requireRole('admin'); return { orders: await all('SELECT o.*, p.method, p.status payment_status, p.reference FROM orders o JOIN payments p ON p.order_id=o.id ORDER BY o.id DESC LIMIT 200') }; });
