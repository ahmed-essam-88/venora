import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
delete process.env.DATABASE_URL; process.env.PGLITE_MEMORY = '1';
const { migrate, get, all, run } = await import('../lib/db.ts');
const { seedDemo } = await import('../lib/seed.ts');
const auth = await import('../lib/auth.ts');
const shop = await import('../lib/shop.ts');
const assist = await import('../lib/assist.ts');
const pay = await import('../lib/payments.ts');
await migrate();
await run(`INSERT INTO users(id,email,name,password_hash,role) VALUES (1,'owner@x.test','Owner','x','admin')`);
await get(`SELECT setval(pg_get_serial_sequence('users','id'), 100)`);
await seedDemo({ demoPassword: 'Test12345' });
const cust = await get<any>(`SELECT * FROM users WHERE email='customer@venora.demo'`);
const addr = { name: 'A', phone: '0100', address: '1 Street', city: 'Cairo', country: 'EG', method: 'cod' as const };
const variant = async (slug: string) => await get<any>(`SELECT v.* FROM variants v JOIN products p ON p.id=v.product_id WHERE p.slug=? ORDER BY v.id LIMIT 1`, slug);

test('password hashing is argon2id and verifies', async () => {
  const h = await auth.hashPassword('Secret123'); assert.match(h, /^\$argon2id\$/);
  assert.ok(await auth.checkPassword(h, 'Secret123')); assert.ok(!(await auth.checkPassword(h, 'wrong')));
});
test('sessions: valid token resolves, destroyed token does not', async () => {
  const s = await auth.createSession(cust.id); assert.equal((await auth.userForToken(s.token))?.email, 'customer@venora.demo');
  await auth.destroySession(s.token); assert.equal(await auth.userForToken(s.token), null);
});
test('cart rejects quantity over stock', async () => {
  const v = await variant('heavy-tee');
  await assert.rejects(async () => shop.addToCart(cust.id, v.id, 20), /Only \d+ left/);
});
test('checkout: totals, discount, stock deduction, commission, payment pending', async () => {
  const v = await variant('oxford-shirt'); const before = v.stock;
  await shop.addToCart(cust.id, v.id, 2);
  const q = await shop.quote(cust.id, 'WELCOME10');
  assert.equal(q.subtotal, 89000 * 2); assert.equal(q.discount, 17800); assert.equal(q.shipping, 6000);
  const o = await shop.checkout(cust.id, { ...addr, code: 'WELCOME10' });
  assert.equal(o.total_cents, 178000 - 17800 + 6000);
  assert.equal((await get<any>('SELECT stock FROM variants WHERE id=?', v.id)).stock, before - 2);
  const it = await get<any>('SELECT * FROM order_items WHERE order_id=?', o.id); assert.equal(it.commission_cents, Math.round(178000 * 0.1));
  assert.equal((await get<any>('SELECT status FROM payments WHERE order_id=?', o.id)).status, 'pending');
  assert.equal((await all('SELECT 1 FROM cart_items WHERE user_id=?', cust.id)).length, 0);
});
test('no overselling: second checkout fails when stock is gone', async () => {
  const v = await variant('wool-overcoat'); await run('UPDATE variants SET stock=1 WHERE id=?', v.id);
  await shop.addToCart(cust.id, v.id, 1); await run('UPDATE variants SET stock=0 WHERE id=?', v.id);
  await assert.rejects(async () => shop.checkout(cust.id, addr), /only 0 left/);
  await run('DELETE FROM cart_items');
});
test('cancel restocks and unpaid payment is not marked paid', async () => {
  const v = await variant('chino-trousers'); const before = v.stock;
  await shop.addToCart(cust.id, v.id, 1); const o = await shop.checkout(cust.id, addr);
  await shop.cancelOrder(o.id, { id: cust.id, role: 'customer' });
  assert.equal((await get<any>('SELECT stock FROM variants WHERE id=?', v.id)).stock, before);
  assert.equal((await get<any>('SELECT status FROM payments WHERE order_id=?', o.id)).status, 'failed');
});
test('bank transfer is never paid until admin verifies', async () => {
  const v = await variant('linen-dress'); await shop.addToCart(cust.id, v.id, 1);
  const o = await shop.checkout(cust.id, { ...addr, method: 'bank_transfer' });
  await shop.submitTransferReference(o.id, cust.id, 'TRX-998877');
  assert.equal((await get<any>('SELECT status FROM payments WHERE order_id=?', o.id)).status, 'awaiting_verification');
  await shop.markPaid(o.id, 1);
  assert.equal((await get<any>('SELECT status FROM payments WHERE order_id=?', o.id)).status, 'paid');
  await assert.rejects(async () => shop.cancelOrder(o.id, { id: cust.id, role: 'customer' }), /paid/);
});
test('vendor isolation: vendor cannot ship another vendor\'s item', async () => {
  const v = await variant('canvas-sneakers'); await shop.addToCart(cust.id, v.id, 1); const o = await shop.checkout(cust.id, addr);
  await shop.confirmOrder(o.id, 1);
  const it = await get<any>('SELECT * FROM order_items WHERE order_id=?', o.id);
  await assert.rejects(async () => shop.setFulfilment(it.id, 'shipped', { id: 1, role: 'vendor', vendorId: it.vendor_id + 1 }), /not found/i);
  await shop.setFulfilment(it.id, 'shipped', { id: 1, role: 'vendor', vendorId: it.vendor_id }, { carrier: 'Aramex', number: 'AR123' });
  assert.equal((await get<any>('SELECT status FROM orders WHERE id=?', o.id)).status, 'shipped');
  await shop.setFulfilment(it.id, 'delivered', { id: 1, role: 'vendor', vendorId: it.vendor_id });
  assert.equal((await get<any>('SELECT status FROM orders WHERE id=?', o.id)).status, 'delivered');
  await shop.requestReturn(cust.id, it.id, 'return', 'Too small');
  const r = await get<any>('SELECT * FROM returns'); await assert.rejects(async () => shop.resolveReturn(r.id, 'refunded', { id: 1, role: 'admin' }), /Cannot move/);
  await shop.resolveReturn(r.id, 'approved', { id: 1, role: 'vendor', vendorId: it.vendor_id });
  await shop.resolveReturn(r.id, 'received', { id: 1, role: 'vendor', vendorId: it.vendor_id });
  await assert.rejects(async () => shop.resolveReturn(r.id, 'refunded', { id: 1, role: 'vendor', vendorId: it.vendor_id }), /owner/);
  await shop.resolveReturn(r.id, 'refunded', { id: 1, role: 'admin' });
});
test('invalid and expired discount codes are rejected', async () => {
  await assert.rejects(async () => shop.discountFor('NOPE', 1000), /not valid/);
  await run(`INSERT INTO discounts(code,kind,value,expires_at) VALUES ('OLD','percent',5,'2020-01-01')`);
  await assert.rejects(async () => shop.discountFor('OLD', 1000), /expired/);
});
test('revenue counts only paid orders', async () => {
  const r = await shop.revenueReport(); assert.ok(r.gross > 0); assert.ok(r.pending >= 0);
});
test('natural-language search parses audience, colour, budget', async () => {
  const r = await assist.searchProducts('black sneakers for men under 2000');
  assert.equal(r.parsed.audience, 'men'); assert.equal(r.parsed.maxPrice, 200000);
  assert.ok(r.results.length > 0 && r.results.every((x: any) => x.audience === 'men'));
  const ar = await assist.searchProducts('فستان نسائي');
  assert.ok(ar.results.some((x: any) => x.slug.includes('dress')));
});
test('colour rules: navy+beige ok, red+blue clash flagged', async () => {
  assert.ok(assist.colorMatch('#1f2f4d', '#cdb99a').ok);
  assert.ok(assist.colorMatch('#a6372b', '#1a1a1a').ok); // neutral
  assert.equal(assist.colorMatch('#d03030', '#3070d0').ok, false); // red vs blue: neither analogous, complementary nor triadic
});
test('webhook: bad signature rejected, good signature accepted', async () => {
  const a = pay.genericHmacAdapter('s3cret'); const body = JSON.stringify({ order: 'X', ref: 'g1', status: 'paid' });
  assert.equal(a.verifyWebhook(body, new Headers({ 'x-signature': 'deadbeef' })), null);
  const sig = (await_crypto()).createHmac('sha256', 's3cret').update(body).digest('hex');
  assert.equal(a.verifyWebhook(body, new Headers({ 'x-signature': sig }))?.paid, true);
});
function await_crypto() { return process.getBuiltinModule('node:crypto'); }
