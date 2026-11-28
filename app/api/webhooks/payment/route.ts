import { api, HttpError } from '@/lib/session';
import { configuredGateway } from '@/lib/payments';
import { get, run, audit } from '@/lib/db';
import { markPaid } from '@/lib/shop';
export const POST = api(async (req) => {
  const gw = configuredGateway(); if (!gw) throw new HttpError(404, 'No payment gateway configured');
  const raw = await req.text(); const ev = gw.verifyWebhook(raw, req.headers);
  if (!ev) throw new HttpError(401, 'Bad signature');
  const o = await get<any>('SELECT o.id, o.total_cents, p.method, p.amount_cents FROM orders o JOIN payments p ON p.order_id=o.id WHERE o.number=?', ev.orderNumber);
  if (!o) throw new HttpError(404, 'Unknown order');
  if (ev.paid) { await run(`UPDATE payments SET method='gateway', gateway=?, reference=? WHERE order_id=?`, gw.name, ev.gatewayRef, o.id); await markPaid(o.id, null, 'gateway webhook ' + ev.gatewayRef); }
  else await audit(null, 'webhook.unpaid', 'order', o.id, ev.gatewayRef);
  return { ok: true };
});
