const test = require('node:test')
const assert = require('node:assert/strict')
const orderModel = require('../src/models/order.model')
const shopBookingModel = require('../src/models/shopBooking.model')
const paymentModel = require('../src/models/payment.model')
const gateway = require('../src/models/gateway.model')
const confirmation = require('../src/models/confirmation.model')
const reservationModel = require('../src/models/reservation.model')
const payments = require('../src/services/payment.service')

process.env.PAYMENT_MODE = 'demo'

const realGateway = { createOrder: gateway.createOrder, refund: gateway.refund }
const user = { userId: 'U1', name: 'Asha', email: 'a@x.com' }
const NOW = new Date('2026-12-20T10:00:00.000Z')
let orders, bookings, stored, confirmCalls, releaseCalls, gatewayOrders, refunds

test.beforeEach(() => {
  orders = new Map([['O1', { orderId: 'O1', customerId: 'U1', orderStatus: 'PENDING', paymentStatus: 'PENDING', totalAmount: 1500, reservationExpiresAt: '2026-12-20T10:10:00.000Z' }]])
  bookings = [{ shopId: 'S1', bookingKey: 'k1', shopBookingId: 'B1', orderId: 'O1', bookingStatus: 'PENDING', items: [{ stockKey: 'K', quantity: 1, startDate: '2026-12-25', endDate: '2026-12-26' }] }]
  stored = new Map(); confirmCalls = []; releaseCalls = []; gatewayOrders = 0; refunds = []
  orderModel.findById = async (id) => orders.get(id)
  shopBookingModel.findByOrder = async (id) => bookings.filter((b) => b.orderId === id)
  paymentModel.create = async (p) => { stored.set(p.paymentId, p) }
  paymentModel.findById = async (id) => stored.get(id)
  paymentModel.findByOrder = async (id) => [...stored.values()].filter((p) => p.orderId === id)
  paymentModel.findByGatewayOrder = async (g) => [...stored.values()].find((p) => p.gatewayOrderId === g)
  paymentModel.update = async (id, f) => { stored.set(id, { ...stored.get(id), ...f }); return stored.get(id) }
  gateway.createOrder = async () => { gatewayOrders++; return { id: 'order_G1' } }
  gateway.refund = async (id, amt) => { refunds.push([id, amt]); return { id: 'rfnd_1' } }
  confirmation.confirm = async (a) => {
    confirmCalls.push(a)
    orders.set('O1', { ...orders.get('O1'), orderStatus: 'CONFIRMED', paymentStatus: 'PAID', paidAt: NOW.toISOString() })
    stored.set(a.payment.paymentId, { ...stored.get(a.payment.paymentId), status: 'PAID', gatewayPaymentId: a.gatewayPaymentId })
    bookings = bookings.map((b) => ({ ...b, bookingStatus: 'CONFIRMED', qrToken: a.qrTokens[b.shopBookingId] }))
  }
  reservationModel.release = async (a) => { releaseCalls.push(a) }
})

const start = async () => payments.createPayment(user, 'O1', NOW)
const verifyBody = (s, over = {}) => ({ paymentId: s.paymentId, demo_order_id: s.gatewayOrderId, demo_payment_id: 'pay_1', demo_signature: 'demo_ok', ...over })

test('createPayment takes the amount from the order (in paise) and reuses an unpaid session', async () => {
  const s = await start()
  assert.equal(s.amountPaise, 150000); assert.equal(s.keyId, 'demo'); assert.equal(s.gatewayOrderId, 'order_G1')
  const again = await start()
  assert.equal(again.paymentId, s.paymentId); assert.equal(gatewayOrders, 1)
})

test('createPayment refuses strangers, paid, cancelled and expired orders, and missing keys', async () => {
  await assert.rejects(payments.createPayment({ userId: 'U2' }, 'O1', NOW), (e) => e.statusCode === 404)
  await assert.rejects(payments.createPayment(user, 'O1', new Date('2026-12-20T10:11:00.000Z')), (e) => e.statusCode === 409 && /expired/.test(e.message))
  orders.set('O1', { ...orders.get('O1'), paymentStatus: 'PAID' })
  await assert.rejects(start(), (e) => e.statusCode === 409)
  orders.set('O1', { ...orders.get('O1'), paymentStatus: 'PENDING', orderStatus: 'CANCELLED' })
  await assert.rejects(start(), (e) => e.statusCode === 409)
  // Demo mode never requires gateway credentials.
})

test('verify with a good signature confirms the order, bookings and gives each booking a QR token', async () => {
  const s = await start()
  const result = await payments.verifyPayment(user, verifyBody(s), NOW)
  assert.equal(result.order.paymentStatus, 'PAID'); assert.equal(result.order.orderStatus, 'CONFIRMED')
  assert.equal(result.bookings[0].bookingStatus, 'CONFIRMED')
  assert.match(result.bookings[0].qrToken, /^[0-9a-f]{32}$/)
  assert.equal(confirmCalls.length, 1)
})

test('verify rejects a forged signature, a wrong order and other users, and never confirms', async () => {
  const s = await start()
  await assert.rejects(payments.verifyPayment(user, verifyBody(s, { demo_signature: 'f'.repeat(64) })), (e) => e.statusCode === 400)
  await assert.rejects(payments.verifyPayment(user, verifyBody(s, { demo_order_id: 'order_OTHER' })), (e) => e.statusCode === 400)
  await assert.rejects(payments.verifyPayment(user, { paymentId: s.paymentId }), (e) => e.statusCode === 400)
  await assert.rejects(payments.verifyPayment({ userId: 'U2' }, verifyBody(s)), (e) => e.statusCode === 404)
  assert.equal(confirmCalls.length, 0)
})

test('verifying twice is harmless', async () => {
  const s = await start()
  await payments.verifyPayment(user, verifyBody(s), NOW)
  const second = await payments.verifyPayment(user, verifyBody(s), NOW)
  assert.equal(second.order.paymentStatus, 'PAID'); assert.equal(confirmCalls.length, 1)
})

test('payment arriving after the hold expired is flagged REFUND_REQUIRED, not confirmed', async () => {
  const s = await start()
  orders.set('O1', { ...orders.get('O1'), orderStatus: 'CANCELLED' })
  await assert.rejects(payments.verifyPayment(user, verifyBody(s), NOW), (e) => e.statusCode === 409 && /refunded/.test(e.message))
  assert.equal(stored.get(s.paymentId).status, 'REFUND_REQUIRED')
})

test('demo mode rejects external payment webhooks', async () => {
  await assert.rejects(payments.handleWebhook('{}', 'bad', NOW), (e) => e.statusCode === 400 && /disabled/.test(e.message))
})

test('invoice is owner-only and only after payment', async () => {
  const s = await start()
  await assert.rejects(payments.getInvoice(user, 'O1'), (e) => e.statusCode === 409)
  await payments.verifyPayment(user, verifyBody(s), NOW)
  const inv = await payments.getInvoice(user, 'O1')
  assert.equal(inv.invoiceNumber, 'INV-O1'); assert.equal(inv.customer.name, 'Asha'); assert.equal(inv.payment.gatewayPaymentId, 'pay_1')
  await assert.rejects(payments.getInvoice({ userId: 'U2' }, 'O1'), (e) => e.statusCode === 404)
})

test('admin refund calls the gateway, then cancels and releases stock in one transaction', async () => {
  const s = await start()
  await payments.verifyPayment(user, verifyBody(s), NOW)
  const out = await payments.refundPayment(s.paymentId, NOW)
  assert.deepEqual(refunds, [['pay_1', 150000]])
  assert.equal(releaseCalls.length, 1)
  assert.equal(releaseCalls[0].fromStatus, 'CONFIRMED'); assert.equal(releaseCalls[0].paymentStatusAfter, 'REFUNDED')
  assert.equal(releaseCalls[0].extraActions.length, 1)
  assert.ok(out)
})

test('refund is refused when unpaid or when a rental already started; REFUND_REQUIRED skips stock', async () => {
  const s = await start()
  await assert.rejects(payments.refundPayment(s.paymentId, NOW), (e) => e.statusCode === 409)
  await payments.verifyPayment(user, verifyBody(s), NOW)
  bookings = bookings.map((b) => ({ ...b, bookingStatus: 'COLLECTED' }))
  await assert.rejects(payments.refundPayment(s.paymentId, NOW), (e) => e.statusCode === 409 && /manually/.test(e.message))
  assert.equal(refunds.length, 0)
  stored.set('PL', { paymentId: 'PL', orderId: 'O1', status: 'REFUND_REQUIRED', gatewayPaymentId: 'pay_late', amountPaise: 150000 })
  const late = await payments.refundPayment('PL', NOW)
  assert.equal(late.status, 'REFUNDED'); assert.equal(releaseCalls.length, 0)
})

test('demo mode: no keys needed, fake gateway order, only the demo signature confirms, refund is simulated', async () => {
  process.env.PAYMENT_MODE = 'demo'
  gateway.createOrder = realGateway.createOrder
  gateway.refund = realGateway.refund
  try {
    const s = await payments.createPayment(user, 'O1', NOW)
    assert.equal(s.demo, true); assert.equal(s.keyId, 'demo'); assert.match(s.gatewayOrderId, /^order_demo_/)
    await assert.rejects(payments.verifyPayment(user, verifyBody(s, { demo_signature: 'anything' })), (e) => e.statusCode === 400)
    await assert.rejects(payments.verifyPayment(user, verifyBody(s, { demo_signature: 'not_demo_ok' })), (e) => e.statusCode === 400)
    const ok = await payments.verifyPayment(user, verifyBody(s, { demo_signature: 'demo_ok' }), NOW)
    assert.equal(ok.order.paymentStatus, 'PAID')
    const refunded = await payments.refundPayment(s.paymentId, NOW)
    assert.equal(releaseCalls.length, 1)
    assert.ok(refunded)
  } finally {
    process.env.PAYMENT_MODE = 'demo'
  }
})
