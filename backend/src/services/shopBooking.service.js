const { TransactWriteCommand } = require('@aws-sdk/lib-dynamodb')
const { doc } = require('../utils/db')
const T = require('../config/tables')
const shopModel = require('../models/shop.model')
const bookingModel = require('../models/shopBooking.model')
const orderModel = require('../models/order.model')
const { dateRange } = require('./inventory.service')
const { badRequest, conflict, notFound, forbidden } = require('../utils/errors')
const notifications = require('../models/notifications.model')

async function ownedBooking(user, bookingId) {
  const shop = await shopModel.findByOwner(user.userId)
  if (!shop) throw notFound('Shop not found')
  const booking = await bookingModel.findById(bookingId)
  if (!booking || booking.shopId !== shop.shopId) throw notFound('Booking not found')
  return booking
}

exports.listMine = async (user) => {
  const shop = await shopModel.findByOwner(user.userId)
  if (!shop) throw notFound('Shop not found')
  const items = (await bookingModel.findAll()).filter((b) => b.shopId === shop.shopId).sort((a,b) => b.createdAt.localeCompare(a.createdAt))
  const orders = await orderModel.findAll()
  const paidOrders = new Set(orders.filter(o => o.paymentStatus === 'PAID').map(o => o.orderId))
  return { items: items.map(({ qrToken, ...b }) => ({ ...b, paymentStatus: paidOrders.has(b.orderId) ? 'PAID' : 'PENDING' })) }
}

exports.decide = async (user, bookingId, decision) => {
  if (!['ACCEPTED', 'REJECTED'].includes(decision)) throw badRequest('Decision must be ACCEPTED or REJECTED')
  const booking = await ownedBooking(user, bookingId)
  if (booking.bookingStatus !== 'CONFIRMED' || booking.shopDecisionStatus) throw conflict('This booking has already been processed')
  const updated = await bookingModel.update(booking, { shopDecisionStatus: decision, shopDecisionAt: new Date().toISOString() })
  await notifications.publish(`Booking ${decision.toLowerCase()}`, `Shop ${booking.shopName} ${decision.toLowerCase()} booking ${booking.shopBookingId}.`)
  return updated
}

exports.processQr = async (user, input = {}) => {
  const { shopBookingId, qrToken, action } = input
  if (!shopBookingId || typeof qrToken !== 'string' || !['PICKUP', 'RETURN'].includes(action)) throw badRequest('Booking ID, QR token and PICKUP or RETURN action are required')
  const booking = await ownedBooking(user, shopBookingId)
  if (!booking.qrToken || booking.qrToken !== qrToken) throw forbidden('QR code is not valid for this booking')
  if (booking.shopDecisionStatus !== 'ACCEPTED') throw conflict('Accept this booking before pickup or return')
  const now = new Date().toISOString()
  const fromStatus = action === 'PICKUP' ? 'CONFIRMED' : 'COLLECTED'
  const toStatus = action === 'PICKUP' ? 'COLLECTED' : 'RETURNED'
  const damageQuantity = Number(input.damageQuantity || 0)
  if (!Number.isInteger(damageQuantity) || damageQuantity < 0) throw badRequest('Damage quantity must be zero or a positive whole number')
  const totalQuantity = booking.items.reduce((n, item) => n + Number(item.quantity), 0)
  if (action === 'RETURN' && damageQuantity > totalQuantity) throw badRequest('Damage quantity cannot exceed the returned quantity')
  if (action === 'PICKUP' && damageQuantity) throw badRequest('Damage can only be recorded during return')
  const updates = []
  const stockChanges = new Map()
  let damageRemaining = damageQuantity
  for (const item of booking.items) {
    const damagedForLine = action === 'RETURN' ? Math.min(damageRemaining, item.quantity) : 0
    damageRemaining -= damagedForLine
    for (const rentalDate of dateRange(item.startDate, item.endDate)) {
      const key = `${item.stockKey}|${rentalDate}`
      const current = stockChanges.get(key) || { stockKey: item.stockKey, rentalDate, quantity: 0, damaged: 0 }
      current.quantity += item.quantity
      current.damaged += damagedForLine
      stockChanges.set(key, current)
    }
  }
  for (const row of stockChanges.values()) {
    const q = row.quantity
    const d = row.damaged
    updates.push({ Update: { TableName: T.INVENTORY, Key: { stockKey: row.stockKey, rentalDate: row.rentalDate }, UpdateExpression: action === 'PICKUP' ? 'SET reservedQuantity = reservedQuantity - :q, rentedQuantity = rentedQuantity + :q, updatedAt = :n' : 'SET rentedQuantity = rentedQuantity - :q, totalQuantity = totalQuantity - :d, availableQuantity = availableQuantity + :free, updatedAt = :n', ConditionExpression: action === 'PICKUP' ? 'reservedQuantity >= :q' : 'rentedQuantity >= :q AND totalQuantity >= :d', ExpressionAttributeValues: action === 'PICKUP' ? { ':q': q, ':n': now } : { ':q': q, ':d': d, ':free': q - d, ':n': now } } })
  }
  updates.push({ Update: { TableName: T.SHOP_BOOKINGS, Key: { shopId: booking.shopId, bookingKey: booking.bookingKey }, UpdateExpression: 'SET bookingStatus = :to, updatedAt = :n' + (action === 'RETURN' ? ', damageQuantity = :d, damageNote = :note, returnedAt = :n' : ', collectedAt = :n'), ConditionExpression: 'bookingStatus = :from AND qrToken = :token', ExpressionAttributeValues: { ':to': toStatus, ':from': fromStatus, ':token': qrToken, ':n': now, ...(action === 'RETURN' ? { ':d': damageQuantity, ':note': String(input.damageNote || '').slice(0, 500) } : {}) } } })
  if (updates.length > 100) throw badRequest('This booking has too many inventory-date records to process in one action. Contact support.')
  await doc.send(new TransactWriteCommand({ TransactItems: updates }))
  await notifications.publish(action === 'PICKUP' ? 'Rental collected' : 'Rental returned', `Booking ${shopBookingId} was marked ${toStatus.toLowerCase()}.`)
  return { shopBookingId, bookingStatus: toStatus, damageQuantity }
}
