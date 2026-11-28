import crypto from 'node:crypto';
import { all, get, run, tx, audit, setting } from './db.ts';

export class ShopError extends Error { status: number; constructor(status: number, msg: string) { super(msg); this.status = status; } }
const bad = (m: string, s = 400): never => { throw new ShopError(s, m); };

export const effPrice = (p: { price_cents: number; sale_price_cents: number | null }) =>
  p.sale_price_cents != null && p.sale_price_cents < p.price_cents ? p.sale_price_cents : p.price_cents;

export const currency = () => setting('currency', 'EGP');
export const globalCommission = () => Number(setting('commission_pct', '10'));
export function commissionFor(vendorId: number) {
  const v = get<any>('SELECT commission_pct FROM vendors WHERE id=?', vendorId);
  return v?.commission_pct ?? globalCommission();
}

export function shippingFee(subtotal: number) {
  const free = Number(setting('free_shipping_over_cents', '300000'));
  return subtotal >= free ? 0 : Number(setting('shipping_flat_cents', '6000'));
}

export function discountFor(code: string | null | undefined, subtotal: number) {
  if (!code) return { cents: 0, row: null as any };
  const d = get<any>('SELECT * FROM discounts WHERE code=? COLLATE NOCASE', code.trim());
  if (!d || !d.active) return bad('Discount code is not valid');
  if (d.expires_at && new Date(d.expires_at) < new Date()) return bad('Discount code has expired');
  if (d.max_uses != null && d.used >= d.max_uses) return bad('Discount code has been fully used');
  if (subtotal < d.min_subtotal_cents) return bad('Order is below the minimum for this code');
  const cents = d.kind === 'percent' ? Math.floor((subtotal * Math.min(d.value, 100)) / 100) : Math.min(d.value, subtotal);
  return { cents, row: d };
}

export function cartLines(userId: number) {
  return all<any>(`SELECT c.variant_id, c.qty, v.sku, v.size, v.color, v.color_hex, v.stock, p.id product_id, p.slug, p.title_en, p.title_ar,
      p.price_cents, p.sale_price_cents, p.status, p.vendor_id, vd.status vendor_status, vd.store_name,
      (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image
    FROM cart_items c JOIN variants v ON v.id=c.variant_id JOIN products p ON p.id=v.product_id JOIN vendors vd ON vd.id=p.vendor_id WHERE c.user_id=?`, userId)
    .map((l) => ({ ...l, unit_cents: effPrice(l), line_cents: effPrice(l) * l.qty }));
}

export function quote(userId: number, code?: string | null) {
  const lines = cartLines(userId);
  const subtotal = lines.reduce((s, l) => s + l.line_cents, 0);
  const d = lines.length ? discountFor(code, subtotal) : { cents: 0, row: null };
  const shipping = lines.length ? shippingFee(subtotal - d.cents) : 0;
  return { lines, subtotal, discount: d.cents, shipping, total: subtotal - d.cents + shipping, currency: currency() };
}

export function addToCart(userId: number, variantId: number, qty: number) {
  if (!Number.isInteger(qty) || qty < 1 || qty > 20) bad('Quantity must be 1 to 20');
  const v = get<any>(`SELECT v.stock, p.status, vd.status vs FROM variants v JOIN products p ON p.id=v.product_id JOIN vendors vd ON vd.id=p.vendor_id WHERE v.id=?`, variantId);
  if (!v || v.status !== 'published' || v.vs !== 'verified') bad('Product not available', 404);
  const have = get<any>('SELECT qty FROM cart_items WHERE user_id=? AND variant_id=?', userId, variantId)?.qty ?? 0;
  if (have + qty > v.stock) bad(v.stock === 0 ? 'Out of stock' : `Only ${v.stock} left in stock`, 409);
  run(`INSERT INTO cart_items(user_id,variant_id,qty) VALUES (?,?,?) ON CONFLICT(user_id,variant_id) DO UPDATE SET qty=qty+excluded.qty`, userId, variantId, qty);
}
export function setCartQty(userId: number, variantId: number, qty: number) {
  if (qty <= 0) return void run('DELETE FROM cart_items WHERE user_id=? AND variant_id=?', userId, variantId);
  const v = get<any>('SELECT stock FROM variants WHERE id=?', variantId);
  if (!v) bad('Not found', 404);
  if (qty > v.stock) bad(`Only ${v.stock} left in stock`, 409);
  run('UPDATE cart_items SET qty=? WHERE user_id=? AND variant_id=?', qty, userId, variantId);
}

export interface CheckoutInput { name: string; phone: string; address: string; city: string; country: string; method: 'cod' | 'bank_transfer'; code?: string | null }

/** Atomic checkout: validates stock inside a write transaction, so two buyers cannot oversell a variant. */
export function checkout(userId: number, input: CheckoutInput) {
  if (!['cod', 'bank_transfer'].includes(input.method)) bad('Unsupported payment method');
  if (input.method === 'cod' && setting('cod_enabled', '1') !== '1') bad('Cash on delivery is not enabled');
  if (input.method === 'bank_transfer' && setting('bank_enabled', '1') !== '1') bad('Bank transfer is not enabled');
  return tx(() => {
    const q = quote(userId, input.code);
    if (!q.lines.length) bad('Your cart is empty');
    for (const l of q.lines) {
      if (l.status !== 'published' || l.vendor_status !== 'verified') bad(`${l.title_en} is no longer available`, 409);
      if (l.qty > l.stock) bad(`${l.title_en} (${l.size}/${l.color}): only ${l.stock} left`, 409);
    }
    const number = 'VN-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const r = run(`INSERT INTO orders(number,user_id,subtotal_cents,discount_cents,shipping_cents,total_cents,currency,discount_code,ship_name,ship_phone,ship_address,ship_city,ship_country)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, number, userId, q.subtotal, q.discount, q.shipping, q.total, q.currency, input.code?.trim() || null,
      input.name, input.phone, input.address, input.city, input.country);
    const orderId = Number(r.lastInsertRowid);
    for (const l of q.lines) {
      const pct = commissionFor(l.vendor_id);
      run(`INSERT INTO order_items(order_id,vendor_id,variant_id,title,sku,size,color,unit_cents,qty,commission_pct,commission_cents) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        orderId, l.vendor_id, l.variant_id, l.title_en, l.sku, l.size, l.color, l.unit_cents, l.qty, pct, Math.round((l.line_cents * pct) / 100));
      const u = run('UPDATE variants SET stock=stock-? WHERE id=? AND stock>=?', l.qty, l.variant_id, l.qty);
      if (u.changes !== 1) bad('Stock changed, please review your cart', 409);
      run(`INSERT INTO stock_movements(variant_id,delta,reason,ref) VALUES (?,?,?,?)`, l.variant_id, -l.qty, 'order', number);
    }
    run(`INSERT INTO payments(order_id,method,status,amount_cents) VALUES (?,?,?,?)`, orderId, input.method, 'pending', q.total);
    if (q.lines.length && input.code) run('UPDATE discounts SET used=used+1 WHERE code=? COLLATE NOCASE', input.code.trim());
    run('DELETE FROM cart_items WHERE user_id=?', userId);
    audit(userId, 'order.create', 'order', orderId, number);
    return { id: orderId, number, total_cents: q.total, currency: q.currency };
  });
}

function restock(orderId: number, reason: string) {
  const o = get<any>('SELECT number FROM orders WHERE id=?', orderId);
  for (const it of all<any>(`SELECT * FROM order_items WHERE order_id=? AND fulfilment!='cancelled'`, orderId)) {
    run('UPDATE variants SET stock=stock+? WHERE id=?', it.qty, it.variant_id);
    run('INSERT INTO stock_movements(variant_id,delta,reason,ref) VALUES (?,?,?,?)', it.variant_id, it.qty, reason, o.number);
    run(`UPDATE order_items SET fulfilment='cancelled' WHERE id=?`, it.id);
  }
}

export function cancelOrder(orderId: number, actor: { id: number; role: string }) {
  return tx(() => {
    const o = get<any>('SELECT * FROM orders WHERE id=?', orderId);
    if (!o) bad('Order not found', 404);
    if (actor.role !== 'admin' && o.user_id !== actor.id) bad('Order not found', 404);
    if (!['placed', 'confirmed'].includes(o.status)) bad('Order can no longer be cancelled (already shipped or closed)', 409);
    const pay = get<any>('SELECT * FROM payments WHERE order_id=?', orderId);
    if (pay.status === 'paid' && actor.role !== 'admin') bad('Order is paid: ask the store owner to cancel and refund it', 409);
    restock(orderId, 'cancel');
    run(`UPDATE orders SET status='cancelled' WHERE id=?`, orderId);
    if (pay.status === 'paid') run(`UPDATE payments SET status='refunded' WHERE id=?`, pay.id); // owner sends the money back manually
    else run(`UPDATE payments SET status='failed' WHERE id=? AND status!='refunded'`, pay.id);
    audit(actor.id, 'order.cancel', 'order', orderId, pay.status === 'paid' ? 'refund recorded; money returned manually by owner' : '');
  });
}

export function recomputeOrderStatus(orderId: number) {
  const items = all<any>('SELECT fulfilment FROM order_items WHERE order_id=?', orderId);
  const live = items.filter((i) => i.fulfilment !== 'cancelled');
  const o = get<any>('SELECT status FROM orders WHERE id=?', orderId);
  if (o.status === 'cancelled') return;
  let s = o.status;
  if (live.length && live.every((i) => i.fulfilment === 'delivered')) s = 'delivered';
  else if (live.some((i) => i.fulfilment === 'shipped' || i.fulfilment === 'delivered')) s = 'shipped';
  if (s !== o.status) run('UPDATE orders SET status=? WHERE id=?', s, orderId);
}

export function confirmOrder(orderId: number, actorId: number) {
  const u = run(`UPDATE orders SET status='confirmed' WHERE id=? AND status='placed'`, orderId);
  if (u.changes !== 1) bad('Order is not in "placed" state', 409);
  audit(actorId, 'order.confirm', 'order', orderId);
}

export function setFulfilment(itemId: number, status: 'shipped' | 'delivered', actor: { id: number; role: string; vendorId?: number }, tracking?: { carrier?: string; number?: string }) {
  return tx(() => {
    const it = get<any>('SELECT oi.*, o.status ostatus FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.id=?', itemId);
    if (!it || (actor.role !== 'admin' && it.vendor_id !== actor.vendorId)) bad('Item not found', 404);
    if (it.ostatus === 'cancelled' || it.fulfilment === 'cancelled') bad('Order is cancelled', 409);
    if (it.ostatus === 'placed') bad('Confirm the order first', 409);
    if (status === 'delivered' && it.fulfilment !== 'shipped') bad('Item must be shipped first', 409);
    if (status === 'shipped' && it.fulfilment !== 'pending') bad('Item already shipped', 409);
    run('UPDATE order_items SET fulfilment=? WHERE id=?', status, itemId);
    if (status === 'shipped' && tracking?.number) run('UPDATE orders SET tracking_carrier=?, tracking_number=? WHERE id=?', tracking.carrier || null, tracking.number, it.order_id);
    recomputeOrderStatus(it.order_id);
    audit(actor.id, 'item.' + status, 'order_item', itemId, tracking?.number || '');
  });
}

export function submitTransferReference(orderId: number, userId: number, reference: string) {
  const ref = reference.trim();
  if (ref.length < 4 || ref.length > 80) bad('Enter the transfer reference from your bank receipt');
  const p = get<any>(`SELECT p.* FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.id=? AND o.user_id=?`, orderId, userId);
  if (!p || p.method !== 'bank_transfer') bad('Not found', 404);
  if (!['pending', 'awaiting_verification'].includes(p.status)) bad('Payment is already ' + p.status, 409);
  run(`UPDATE payments SET reference=?, status='awaiting_verification' WHERE id=?`, ref, p.id);
  audit(userId, 'payment.reference', 'order', orderId);
}

/** Only an administrator (or a verified gateway webhook) can mark a payment paid. */
export function markPaid(orderId: number, actorId: number | null, note = '') {
  const p = get<any>('SELECT * FROM payments WHERE order_id=?', orderId);
  if (!p) bad('Payment not found', 404);
  if (p.status === 'paid') return;
  if (['refunded', 'failed'].includes(p.status)) bad('Payment is ' + p.status, 409);
  run(`UPDATE payments SET status='paid', verified_by=?, verified_at=datetime('now') WHERE id=?`, actorId, p.id);
  audit(actorId, 'payment.paid', 'order', orderId, note || p.method);
}
export function rejectPayment(orderId: number, actorId: number) {
  const u = run(`UPDATE payments SET status='pending', reference=NULL WHERE order_id=? AND status='awaiting_verification'`, orderId);
  if (u.changes !== 1) bad('Nothing to reject', 409);
  audit(actorId, 'payment.reject', 'order', orderId);
}

export function requestReturn(userId: number, orderItemId: number, kind: 'return' | 'exchange', reason: string) {
  const it = get<any>(`SELECT oi.*, o.user_id, o.created_at, o.status ostatus FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.id=?`, orderItemId);
  if (!it || it.user_id !== userId) bad('Item not found', 404);
  if (it.fulfilment !== 'delivered') bad('Only delivered items can be returned', 409);
  if (reason.trim().length < 3) bad('Please give a reason');
  if (get('SELECT 1 FROM returns WHERE order_item_id=? AND status NOT IN (\'rejected\')', orderItemId)) bad('A return is already open for this item', 409);
  run('INSERT INTO returns(order_item_id,user_id,kind,reason) VALUES (?,?,?,?)', orderItemId, userId, kind, reason.trim().slice(0, 500));
}

export function resolveReturn(returnId: number, status: 'approved' | 'rejected' | 'received' | 'refunded', actor: { id: number; role: string; vendorId?: number }) {
  return tx(() => {
    const r = get<any>(`SELECT r.*, oi.vendor_id, oi.variant_id, oi.qty FROM returns r JOIN order_items oi ON oi.id=r.order_item_id WHERE r.id=?`, returnId);
    if (!r || (actor.role !== 'admin' && r.vendor_id !== actor.vendorId)) bad('Return not found', 404);
    const flow: Record<string, string[]> = { requested: ['approved', 'rejected'], approved: ['received'], received: ['refunded'] };
    if (!(flow[r.status] || []).includes(status)) bad(`Cannot move from ${r.status} to ${status}`, 409);
    if (status === 'refunded' && actor.role !== 'admin') bad('Only the store owner records refunds', 403);
    if (status === 'received') { run('UPDATE variants SET stock=stock+? WHERE id=?', r.qty, r.variant_id); run('INSERT INTO stock_movements(variant_id,delta,reason,ref) VALUES (?,?,?,?)', r.variant_id, r.qty, 'return', 'return#' + returnId); }
    run('UPDATE returns SET status=? WHERE id=?', status, returnId);
    audit(actor.id, 'return.' + status, 'return', returnId);
  });
}

export function invoiceData(orderId: number) {
  const o = get<any>('SELECT o.*, u.name customer, u.email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?', orderId);
  if (!o) return null;
  return { order: o, items: all<any>('SELECT * FROM order_items WHERE order_id=?', orderId), payment: get<any>('SELECT * FROM payments WHERE order_id=?', orderId), seller: { name: setting('business_name', 'VENORA'), details: setting('business_details', '') } };
}

export function revenueReport(vendorId?: number) {
  const w = vendorId ? 'AND oi.vendor_id=?' : '';
  const a = vendorId ? [vendorId] : [];
  const sums = get<any>(`SELECT COALESCE(SUM(oi.unit_cents*oi.qty),0) gross, COALESCE(SUM(oi.commission_cents),0) commission, COUNT(DISTINCT o.id) orders
    FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN payments p ON p.order_id=o.id
    WHERE p.status='paid' AND oi.fulfilment!='cancelled' ${w}`, ...a);
  const refunded = get<any>(`SELECT COALESCE(SUM(oi.unit_cents*oi.qty),0) v FROM returns r JOIN order_items oi ON oi.id=r.order_item_id WHERE r.status='refunded' ${w}`, ...a).v;
  const pending = get<any>(`SELECT COALESCE(SUM(oi.unit_cents*oi.qty),0) v FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN payments p ON p.order_id=o.id WHERE p.status IN ('pending','awaiting_verification') AND o.status!='cancelled' ${w}`, ...a).v;
  const daily = all<any>(`SELECT date(o.created_at) day, SUM(oi.unit_cents*oi.qty) revenue, COUNT(DISTINCT o.id) orders FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN payments p ON p.order_id=o.id
    WHERE p.status='paid' AND oi.fulfilment!='cancelled' ${w} GROUP BY day ORDER BY day DESC LIMIT 30`, ...a).reverse();
  const top = all<any>(`SELECT oi.title, SUM(oi.qty) units, SUM(oi.unit_cents*oi.qty) revenue FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.status!='cancelled' ${w} GROUP BY oi.title ORDER BY units DESC LIMIT 5`, ...a);
  return { ...sums, refunded, pending, net: sums.gross - refunded, vendor_payout: sums.gross - sums.commission - refunded, daily, top, currency: currency() };
}
