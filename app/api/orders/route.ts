import { api, requireRole } from '@/lib/session';
import { all } from '@/lib/db';
export const GET = api(async () => { const u = await requireRole(); return { orders: await all('SELECT o.*, p.method, p.status payment_status FROM orders o JOIN payments p ON p.order_id=o.id WHERE o.user_id=? ORDER BY o.id DESC', u.id) }; });
