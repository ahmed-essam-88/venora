// Provider-independent online gateway adapter. No provider is bundled: connecting one is an owner decision
// (processing fees are charged by the gateway, not by this app). Payments are marked paid ONLY via a verified webhook.
import crypto from 'node:crypto';
export interface GatewayAdapter { name: string; verifyWebhook(rawBody: string, headers: Headers): { orderNumber: string; gatewayRef: string; paid: boolean } | null }

/** Generic HMAC-SHA256 adapter: expects header x-signature = hex(hmac(secret, rawBody)) and JSON {order, ref, status:"paid"}. */
export function genericHmacAdapter(secret: string): GatewayAdapter {
  return {
    name: 'generic-hmac',
    verifyWebhook(raw, headers) {
      const sig = headers.get('x-signature') || '';
      const exp = crypto.createHmac('sha256', secret).update(raw).digest('hex');
      if (sig.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return null;
      const j = JSON.parse(raw);
      return { orderNumber: String(j.order), gatewayRef: String(j.ref), paid: j.status === 'paid' };
    },
  };
}
export function configuredGateway(): GatewayAdapter | null {
  const s = process.env.GATEWAY_WEBHOOK_SECRET;
  return s ? genericHmacAdapter(s) : null;
}
