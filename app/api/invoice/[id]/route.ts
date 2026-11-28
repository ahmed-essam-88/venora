import PDFDocument from 'pdfkit';
import { requireRole, HttpError } from '@/lib/session';
import { invoiceData } from '@/lib/shop';
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  let u; try { u = await requireRole(); } catch { return new Response('Sign in required', { status: 401 }); }
  const d = await invoiceData(Number((await ctx.params).id));
  if (!d || (u.role !== 'admin' && d.order.user_id !== u.id)) return new Response('Not found', { status: 404 });
  const doc = new PDFDocument({ margin: 50 }); const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<void>((r) => doc.on('end', () => r()));
  const m = (c: number) => (c / 100).toFixed(2) + ' ' + d.order.currency;
  doc.fontSize(22).text(d.seller.name).fontSize(9).text(d.seller.details).moveDown();
  doc.fontSize(16).text('Invoice ' + d.order.number).fontSize(10).text('Date: ' + d.order.created_at).text('Customer: ' + d.order.customer + ' <' + d.order.email + '>')
    .text(`Ship to: ${d.order.ship_name}, ${d.order.ship_address}, ${d.order.ship_city}, ${d.order.ship_country}`).moveDown();
  d.items.forEach((i: any) => doc.text(`${i.title} (${i.size}/${i.color}) SKU ${i.sku}  x${i.qty}  @ ${m(i.unit_cents)}  =  ${m(i.unit_cents * i.qty)}`));
  doc.moveDown().text('Subtotal: ' + m(d.order.subtotal_cents)).text('Discount: -' + m(d.order.discount_cents)).text('Shipping: ' + m(d.order.shipping_cents)).fontSize(13).text('Total: ' + m(d.order.total_cents)).fontSize(10).moveDown()
    .text(`Payment: ${d.payment.method.replace('_', ' ')} (${d.payment.status})` + (d.payment.reference ? ' ref ' + d.payment.reference : ''));
  doc.end(); await done;
  void HttpError;
  return new Response(Buffer.concat(chunks), { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${d.order.number}.pdf"` } });
}
