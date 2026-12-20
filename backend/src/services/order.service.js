const crypto = require('node:crypto')
const orderModel = require('../models/order.model')
const shopBookingModel = require('../models/shopBooking.model')
const reviewModel = require('../models/review.model')
const reservationModel = require('../models/reservation.model')
const { badRequest, notFound, conflict } = require('../utils/errors')
const { cleanLines, loadLines, aggregateByStockDate } = require('./availability.service')
const { dateRange } = require('./inventory.service')

const HOLD_MINUTES = 15
const newId = (prefix) => prefix + crypto.randomBytes(5).toString('hex').toUpperCase()

/** [{stockKey, rentalDate, quantity}] sorted so the same order always locks rows in the same order. */
function toReservations(lines) {
  return [...aggregateByStockDate(lines)]
    .map(([composite, quantity]) => {
      const cut = composite.lastIndexOf('|')
      return { stockKey: composite.slice(0, cut), rentalDate: composite.slice(cut + 1), quantity }
    })
    .sort((a, b) => (a.stockKey + a.rentalDate).localeCompare(b.stockKey + b.rentalDate))
}

const describe = (line) => `${line.product?.name || line.productId} (size ${line.size})`

async function createOrder(user, rawItems, now = new Date()) {
  const lines = await loadLines(cleanLines(rawItems, now))
  const bad = lines.find((line) => line.reason)
  if (bad) throw conflict(`${describe(bad)}: ${bad.reason}`)

  const nowISO = now.toISOString()
  const reservations = toReservations(lines)
  const orderId = newId('O')

  // One shop booking per shop; prices always come from the Products table, never from the browser.
  const byShop = new Map()
  for (const line of lines) {
    const days = line.dates.length
    const rentalAmount = line.product.rentalPricePerDay * days * line.quantity
    const securityDeposit = line.product.securityDeposit * line.quantity
    const item = {
      productId: line.product.productId,
      productName: line.product.name,
      size: line.size,
      quantity: line.quantity,
      stockKey: line.stockKey,
      startDate: line.startDate,
      endDate: line.endDate,
      days,
      rentalPricePerDay: line.product.rentalPricePerDay,
      securityDeposit: line.product.securityDeposit,
      rentalAmount,
      deposit: securityDeposit,
    }
    const shopId = line.product.shopId
    if (!byShop.has(shopId)) byShop.set(shopId, { shopId, shopName: line.shop.shopName, items: [] })
    byShop.get(shopId).items.push(item)
  }

  const bookings = [...byShop.values()].map((group) => {
    const shopBookingId = newId('B')
    const bookingKey = `${nowISO}#${shopBookingId}`
    return {
      shopId: group.shopId,
      bookingKey,
      shopBookingId,
      orderId,
      customerId: user.userId,
      bookingStatus: 'PENDING',
      pickupDate: group.items.reduce((v, i) => (i.startDate < v ? i.startDate : v), group.items[0].startDate),
      returnDate: group.items.reduce((v, i) => (i.endDate > v ? i.endDate : v), group.items[0].endDate),
      items: group.items,
      rentalAmount: group.items.reduce((s, i) => s + i.rentalAmount, 0),
      securityDeposit: group.items.reduce((s, i) => s + i.deposit, 0),
      shopName: group.shopName,
      createdAt: nowISO,
      createdAtShopBookingId: bookingKey,
    }
  })

  const subtotal = bookings.reduce((s, b) => s + b.rentalAmount, 0)
  const totalDeposit = bookings.reduce((s, b) => s + b.securityDeposit, 0)
  const order = {
    orderId,
    customerId: user.userId,
    orderStatus: 'PENDING',
    paymentStatus: 'PENDING',
    subtotal,
    discount: 0,
    totalDeposit,
    totalAmount: subtotal + totalDeposit - 0,
    shopBookingIds: bookings.map((b) => b.shopBookingId),
    createdAt: nowISO,
    reservationExpiresAt: new Date(now.getTime() + HOLD_MINUTES * 60000).toISOString(),
  }

  if (reservations.length + 1 + bookings.length > reservationModel.MAX_ACTIONS) {
    throw badRequest('This order is too large. Please split it into smaller orders.')
  }

  try {
    await reservationModel.reserve({ reservations, order, bookings, now: nowISO })
  } catch (error) {
    if (error.reservationIndex !== undefined) {
      const failed = reservations[error.reservationIndex]
      const line = lines.find((l) => l.stockKey === failed.stockKey)
      throw conflict(`${describe(line)} is no longer available on ${failed.rentalDate}`)
    }
    throw error
  }
  return { order, bookings }
}

const getOrderById = (orderId) => orderModel.findById(orderId)

/** Owner-only read. A stranger gets 404, so order ids cannot be probed. */
async function getOrder(user, orderId) {
  const order = await orderModel.findById(orderId)
  if (!order || order.customerId !== user.userId) throw notFound('Order not found')
  const bookings = await shopBookingModel.findByOrder(orderId)
  const returned = bookings.filter((b) => b.bookingStatus === 'RETURNED')
  if (returned.length) {
    const reviews = await Promise.all([...new Set(returned.map((b) => b.shopId))].map((id) => reviewModel.findByShop(id)))
    const reviewed = new Set(reviews.flat().map((r) => r.shopBookingId))
    returned.forEach((b) => { b.reviewSubmitted = reviewed.has(b.shopBookingId) })
  }
  bookings.sort((a, b) => a.bookingKey.localeCompare(b.bookingKey))
  return { order, bookings }
}

/** Gives the held stock back and cancels the order and its bookings in one transaction. */
async function releaseOrder(orderId, { requirePaymentPending = false, now = new Date() } = {}) {
  const order = await orderModel.findById(orderId)
  if (!order) throw notFound('Order not found')
  if (order.orderStatus !== 'PENDING' || (requirePaymentPending && order.paymentStatus !== 'PENDING')) {
    throw conflict('This order can no longer be cancelled')
  }
  const bookings = await shopBookingModel.findByOrder(orderId)
  const lines = bookings.flatMap((b) => b.items.map((i) => ({ stockKey: i.stockKey, quantity: i.quantity, dates: dateRange(i.startDate, i.endDate) })))
  try {
    await reservationModel.release({ reservations: toReservations(lines), order, bookings, now: now.toISOString(), requirePaymentPending })
  } catch (error) {
    if (error?.name === 'TransactionCanceledException') throw conflict('This order can no longer be cancelled')
    throw error
  }
  return { ...order, orderStatus: 'CANCELLED' }
}

async function cancelOrder(user, orderId) {
  const current = await getOrder(user, orderId) // 404 unless it is theirs
  if (current.order.paymentStatus === 'PAID') {
    if (current.order.orderStatus !== 'CONFIRMED') throw conflict('This order cannot be cancelled in its current state')
    if (current.bookings.some((b) => ['COLLECTED', 'RETURNED'].includes(b.bookingStatus))) throw conflict('A rental that has been collected cannot be cancelled online')
    await orderModel.update(orderId, { orderStatus: 'CANCELLATION_REQUESTED', cancellationRequestedAt: new Date().toISOString() })
    return getOrder(user, orderId)
  }
  await releaseOrder(orderId, { requirePaymentPending: true })
  return getOrder(user, orderId)
}

/** Cancels every unpaid order whose 15-minute hold has passed. Returns how many were released. */
async function expirePendingOrders(nowISO = new Date().toISOString()) {
  const expired = await orderModel.findExpiredPending(nowISO)
  let released = 0
  for (const order of expired) {
    try {
      await releaseOrder(order.orderId, { requirePaymentPending: true, now: new Date(nowISO) })
      released++
    } catch (error) {
      if (error.statusCode !== 409 && error.statusCode !== 404) throw error // paid or cancelled meanwhile
    }
  }
  return released
}

module.exports = { createOrder, getOrder, cancelOrder, getOrderById, releaseOrder, expirePendingOrders, toReservations }
