// Demo-only payment adapter. It never contacts a real payment provider or moves money.
const crypto = require('node:crypto')
const DEMO_SIGNATURE = 'demo_ok'
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}
module.exports = {
  isDemo: () => true,
  isConfigured: () => true,
  publicKeyId: () => 'demo',
  DEMO_SIGNATURE,
  createOrder: async ({ amountPaise }) => ({ id: `order_demo_${amountPaise}_${crypto.randomBytes(5).toString('hex')}` }),
  verifyPaymentSignature: (_orderId, _paymentId, signature) => safeEqual(DEMO_SIGNATURE, signature),
  verifyWebhookSignature: () => false,
  refund: async (_paymentId, amountPaise) => ({ id: `rfnd_demo_${amountPaise}_${crypto.randomBytes(5).toString('hex')}` }),
}
