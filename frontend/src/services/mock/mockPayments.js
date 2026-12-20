// Pretend payment gateway for mock mode (no AWS, no external gateway). Same rules as the real backend:
// only a "signed" verify call confirms an order, and the amount comes from the order.
import { auth } from '@/services/auth.service'

const ORDERS = 'wg_mock_orders'
const BOOKINGS = 'wg_mock_bookings'
const PAYMENTS = 'wg_mock_payments'
export const MOCK_SIGNATURE = 'demo_ok' // same value the backend's demo gateway accepts

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))
const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms))
const fail = (message, status) => Object.assign(new Error(message), { status })
const hex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('')
const me = async () => { const u = await auth.current(); if (!u) throw fail('Please log in.', 401); return u }

export const mockPayments = {
  async create(orderId) {
    await delay()
    const user = await me()
    const order = read(ORDERS, {})[orderId]
    if (!order || order.customerId !== user.sub) throw fail('Order not found', 404)
    if (order.orderStatus !== 'PENDING' || order.paymentStatus !== 'PENDING') throw fail('This order is not waiting for payment', 409)
    if (order.reservationExpiresAt <= new Date().toISOString()) throw fail('Your reservation has expired. Please book again.', 409)
    const payments = read(PAYMENTS, {})
    let payment = Object.values(payments).find((p) => p.orderId === orderId && ['CREATED', 'FAILED'].includes(p.status))
    if (!payment) {
      payment = {
        paymentId: 'P' + hex(5).toUpperCase(), orderId, customerId: user.sub, amount: order.totalAmount, amountPaise: Math.round(order.totalAmount * 100),
        currency: 'INR', gateway: 'DEMO', gatewayOrderId: 'order_' + hex(7), status: 'CREATED', createdAt: new Date().toISOString(),
      }
      write(PAYMENTS, { ...payments, [payment.paymentId]: payment })
    }
    return { paymentId: payment.paymentId, orderId, keyId: 'demo', gatewayOrderId: payment.gatewayOrderId, amountPaise: payment.amountPaise, currency: 'INR' }
  },

  async verify(body) {
    await delay()
    const user = await me()
    const payments = read(PAYMENTS, {})
    const payment = payments[body.paymentId]
    if (!payment || payment.customerId !== user.sub) throw fail('Payment not found', 404)
    if (body.demo_order_id !== payment.gatewayOrderId || body.demo_signature !== MOCK_SIGNATURE) throw fail('Payment signature is not valid', 400)
    const orders = read(ORDERS, {})
    const order = orders[payment.orderId]
    if (order.paymentStatus !== 'PAID') {
      if (order.orderStatus !== 'PENDING') throw fail('This order can no longer be paid', 409)
      const now = new Date().toISOString()
      orders[order.orderId] = { ...order, orderStatus: 'CONFIRMED', paymentStatus: 'PAID', paidAt: now, paymentId: payment.paymentId }
      payments[payment.paymentId] = { ...payment, status: 'PAID', gatewayPaymentId: body.demo_payment_id, paidAt: now }
      write(ORDERS, orders); write(PAYMENTS, payments)
      write(BOOKINGS, read(BOOKINGS, []).map((b) => (b.orderId === order.orderId ? { ...b, bookingStatus: 'CONFIRMED', qrToken: hex(16) } : b)))
    }
    const bookings = read(BOOKINGS, []).filter((b) => b.orderId === payment.orderId)
    return { order: read(ORDERS, {})[payment.orderId], bookings, payment: read(PAYMENTS, {})[payment.paymentId] }
  },

  async fail(paymentId) {
    await delay(100)
    const payments = read(PAYMENTS, {})
    if (payments[paymentId]) write(PAYMENTS, { ...payments, [paymentId]: { ...payments[paymentId], status: 'FAILED', failureReason: 'Card declined (demo)' } })
  },

  async invoice(orderId) {
    await delay(120)
    const user = await me()
    const order = read(ORDERS, {})[orderId]
    if (!order || order.customerId !== user.sub) throw fail('Order not found', 404)
    if (order.paymentStatus !== 'PAID') throw fail('The invoice is available after payment', 409)
    const payment = Object.values(read(PAYMENTS, {})).find((p) => p.orderId === orderId && ['PAID', 'REFUNDED'].includes(p.status))
    return {
      invoiceNumber: `INV-${orderId}`, issuedAt: order.paidAt, customer: { name: user.name || '', email: user.email || '' }, order,
      bookings: read(BOOKINGS, []).filter((b) => b.orderId === orderId),
      payment: payment && { paymentId: payment.paymentId, gatewayPaymentId: payment.gatewayPaymentId, method: payment.gateway, status: payment.status },
    }
  },
}
