const crypto = require('node:crypto')
const orderModel = require('../models/order.model')
const shopBookingModel = require('../models/shopBooking.model')
const paymentModel = require('../models/payment.model')
const gateway = require('../models/gateway.model')
const confirmation = require('../models/confirmation.model')
const reservationModel = require('../models/reservation.model')
const { badRequest, notFound, conflict, HttpError } = require('../utils/errors')
const { dateRange } = require('./inventory.service')
const { toReservations } = require('./order.service')
const notifications = require('../models/notifications.model')
const s3Model = require('../models/s3.model')

const newId = (prefix) => prefix + crypto.randomBytes(5).toString('hex').toUpperCase()
const toPaise = (rupees) => Math.round(Number(rupees) * 100)

async function ownedOrder(user, orderId) {
  const order = await orderModel.findById(orderId)
  if (!order || order.customerId !== user.userId) throw notFound('Order not found')
  return order
}

async function state(orderId, paymentId) {
  const [order, bookings, payment] = await Promise.all([orderModel.findById(orderId), shopBookingModel.findByOrder(orderId), paymentModel.findById(paymentId)])
  bookings.sort((a, b) => a.bookingKey.localeCompare(b.bookingKey))
  return { order, bookings, payment }
}

/** Step 1: ask the gateway for a payment session for this order. The amount comes from OUR order, never from the browser. */
async function createPayment(user, orderId, now = new Date()) {
  if (!gateway.isConfigured()) throw new HttpError(503, 'Payments are not configured yet')
  const order = await ownedOrder(user, orderId)
  if (order.orderStatus !== 'PENDING' || order.paymentStatus !== 'PENDING') throw conflict('This order is not waiting for payment')
  if (order.reservationExpiresAt <= now.toISOString()) throw conflict('Your reservation has expired. Please book again.')

  // Reuse an unpaid session for the same order so retries do not create duplicates.
  const existing = (await paymentModel.findByOrder(orderId)).find((p) => ['CREATED', 'FAILED'].includes(p.status) && p.amountPaise === toPaise(order.totalAmount))
  const payment = existing || await (async () => {
    const paymentId = newId('P')
    const amountPaise = toPaise(order.totalAmount)
    let gatewayOrder
    try {
      gatewayOrder = await gateway.createOrder({ amountPaise, receipt: orderId, notes: { orderId, paymentId } })
    } catch (error) {
      console.error('Gateway createOrder failed', error.message)
      throw new HttpError(502, 'The payment gateway could not start the payment. Please try again.')
    }
    const created = {
      paymentId, orderId, customerId: user.userId, amount: order.totalAmount, amountPaise, currency: 'INR',
      gateway: 'DEMO', gatewayOrderId: gatewayOrder.id, status: 'CREATED', createdAt: now.toISOString(),
    }
    await paymentModel.create(created)
    return created
  })()

  return { paymentId: payment.paymentId, orderId, demo: gateway.isDemo(), keyId: gateway.publicKeyId(), gatewayOrderId: payment.gatewayOrderId, amountPaise: payment.amountPaise, currency: payment.currency }
}

/** Marks everything paid in one transaction. Safe to call twice (browser verify + webhook). */
async function confirmPaid(payment, gatewayPaymentId, signature, now = new Date()) {
  const order = await orderModel.findById(payment.orderId)
  if (!order) throw notFound('Order not found')
  if (payment.status === 'PAID' || order.paymentStatus === 'PAID') return state(order.orderId, payment.paymentId)

  if (order.orderStatus === 'CANCELLED') {
    // The hold ran out and the stock was released before the money arrived: keep the money safe, an admin refunds it.
    await paymentModel.update(payment.paymentId, { status: 'REFUND_REQUIRED', gatewayPaymentId, updatedAt: now.toISOString() })
    throw conflict('Your reservation expired before the payment arrived. The amount will be refunded.')
  }
  if (order.orderStatus !== 'PENDING' || order.paymentStatus !== 'PENDING') throw conflict('This order is not waiting for payment')
  if (payment.amountPaise !== toPaise(order.totalAmount)) throw conflict('The order total changed. Please contact support.')

  const bookings = await shopBookingModel.findByOrder(order.orderId)
  const qrTokens = Object.fromEntries(bookings.map((b) => [b.shopBookingId, crypto.randomBytes(16).toString('hex')]))
  try {
    await confirmation.confirm({ payment, order, bookings, gatewayPaymentId, signature, qrTokens, now: now.toISOString() })
  } catch (error) {
    if (error?.name !== 'TransactionCanceledException') throw error
    const latest = await orderModel.findById(order.orderId)
    if (latest.paymentStatus !== 'PAID') throw conflict('This order can no longer be paid')
  }
  await notifications.publish('WinterGear payment confirmed', `Demo payment confirmed for order ${order.orderId}.`)
  return state(order.orderId, payment.paymentId)
}

/** Step 2: the browser reports success; we do NOT trust it until the signature checks out. */
async function verifyPayment(user, body = {}, now = new Date()) {
  const { paymentId, demo_order_id: gatewayOrderId, demo_payment_id: gatewayPaymentId, demo_signature: signature } = body
  if (![paymentId, gatewayOrderId, gatewayPaymentId, signature].every((v) => typeof v === 'string' && v)) throw badRequest('Missing payment details')
  const payment = await paymentModel.findById(paymentId)
  if (!payment || payment.customerId !== user.userId) throw notFound('Payment not found')
  if (payment.gatewayOrderId !== gatewayOrderId) throw badRequest('Payment does not match this order')
  if (!gateway.verifyPaymentSignature(gatewayOrderId, gatewayPaymentId, signature)) throw badRequest('Payment signature is not valid')
  return confirmPaid(payment, gatewayPaymentId, signature, now)
}

/** Disabled in demo-only mode: there is no external payment gateway webhook. */
async function handleWebhook(rawBody, signature, now = new Date()) {
  if (gateway.isDemo()) throw badRequest('External payment webhooks are disabled in demo payment mode')
  if (!gateway.verifyWebhookSignature(rawBody, signature)) throw badRequest('Invalid webhook signature')
  let event
  try { event = JSON.parse(rawBody) } catch { throw badRequest('Invalid webhook body') }
  const entity = event.payload?.payment?.entity
  if (!entity?.order_id) return { received: true }
  const payment = await paymentModel.findByGatewayOrder(entity.order_id)
  if (!payment) return { received: true }

  if (['payment.captured', 'order.paid'].includes(event.event)) {
    if (entity.amount !== payment.amountPaise) return { received: true, ignored: 'amount mismatch' }
    try { await confirmPaid(payment, entity.id, null, now) } catch (error) { if (error.statusCode !== 409) throw error }
  } else if (event.event === 'payment.failed' && payment.status === 'CREATED') {
    await paymentModel.update(payment.paymentId, { status: 'FAILED', failureReason: entity.error_description || 'Payment failed', updatedAt: now.toISOString() })
  }
  return { received: true }
}

async function getInvoice(user, orderId) {
  const order = await ownedOrder(user, orderId)
  if (order.paymentStatus !== 'PAID') throw conflict('The invoice is available after payment')
  const [bookings, payments] = await Promise.all([shopBookingModel.findByOrder(orderId), paymentModel.findByOrder(orderId)])
  const payment = payments.find((p) => ['PAID', 'REFUNDED'].includes(p.status))
  const sortedBookings = bookings.sort((a, b) => a.bookingKey.localeCompare(b.bookingKey))
  const invoiceNumber = `INV-${order.orderId}`
  const esc = (v) => String(v ?? '').replace(/[&<>\"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[c]))
  const rows = sortedBookings.flatMap((b) => b.items.map((i) => `<tr><td>${esc(i.productName)} (${esc(i.size)})</td><td>${esc(i.startDate)} – ${esc(i.endDate)}</td><td>${i.quantity}</td><td>₹${i.rentalAmount}</td><td>₹${i.deposit}</td></tr>`)).join('')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${invoiceNumber}</title><style>body{font:14px Arial,sans-serif;max-width:850px;margin:40px auto;color:#222}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{padding:10px;border-bottom:1px solid #ddd;text-align:left}.total{font-size:18px;font-weight:bold}.muted{color:#666}@media print{button{display:none}}</style></head><body><h1>WinterGear Invoice</h1><p>${invoiceNumber}</p><p>Billed to ${esc(user.name)} (${esc(user.email)})</p><table><thead><tr><th>Item</th><th>Rental dates</th><th>Qty</th><th>Rent</th><th>Deposit</th></tr></thead><tbody>${rows}</tbody></table><p>Rental charges: ₹${order.subtotal}</p><p>Refundable deposits: ₹${order.totalDeposit}</p><p class="total">Total paid: ₹${order.totalAmount}</p><p class="muted">Demo payment only. This document is generated by WinterGear.</p><button onclick="window.print()">Print / Save PDF</button></body></html>`
  const invoiceFileUrl = process.env.UPLOADS_BUCKET ? await s3Model.storeInvoice(`invoices/${user.userId}/${orderId}.html`, html) : null
  return {
    invoiceNumber,
    issuedAt: order.paidAt,
    customer: { name: user.name || '', email: user.email || '' },
    order,
    bookings: sortedBookings,
    payment: payment && { paymentId: payment.paymentId, gatewayPaymentId: payment.gatewayPaymentId, method: payment.gateway, status: payment.status },
    invoiceFileUrl,
  }
}

/** Admin: refund a paid order (or an expired order whose money arrived late). */
async function refundPayment(paymentId, now = new Date()) {
  const payment = await paymentModel.findById(paymentId)
  if (!payment) throw notFound('Payment not found')
  if (!['PAID', 'REFUND_REQUIRED'].includes(payment.status)) throw conflict('Only paid payments can be refunded')
  if (!payment.gatewayPaymentId) throw conflict('This payment has no demo payment reference')
  const order = await orderModel.findById(payment.orderId)
  const nowISO = now.toISOString()

  let bookings = []
  if (payment.status === 'PAID') {
    bookings = await shopBookingModel.findByOrder(payment.orderId)
    if (!['CONFIRMED', 'CANCELLATION_REQUESTED'].includes(order.orderStatus) || bookings.some((b) => b.bookingStatus !== 'CONFIRMED')) {
      throw conflict('Rental already started, refund it manually from the gateway dashboard')
    }
  }

  let refund
  try {
    refund = await gateway.refund(payment.gatewayPaymentId, payment.amountPaise, { orderId: payment.orderId, paymentId })
  } catch (error) {
    console.error('Gateway refund failed', error.message)
    throw new HttpError(502, `The demo refund could not be recorded: ${error.message}`)
  }

  if (payment.status === 'REFUND_REQUIRED') {
    await paymentModel.update(paymentId, { status: 'REFUNDED', refundId: refund.id, refundedAt: nowISO, updatedAt: nowISO })
  } else {
    const lines = bookings.flatMap((b) => b.items.map((i) => ({ stockKey: i.stockKey, quantity: i.quantity, dates: dateRange(i.startDate, i.endDate) })))
    await reservationModel.release({
      reservations: toReservations(lines), order, bookings, now: nowISO,
      fromStatus: 'CONFIRMED', orderFromStatus: order.orderStatus, paymentStatusAfter: 'REFUNDED',
      extraActions: [confirmation.refundPaymentAction({ paymentId, refundId: refund.id, now: nowISO })],
    })
  }
  return paymentModel.findById(paymentId)
}

module.exports = { createPayment, verifyPayment, handleWebhook, getInvoice, refundPayment, confirmPaid }
