const { TransactWriteCommand } = require('@aws-sdk/lib-dynamodb')
const T = require('../config/tables')
const { doc } = require('../utils/db')

const MAX_ACTIONS = 100 // DynamoDB TransactWriteItems limit

const stockUpdate = (r, expression, condition, now) => ({
  Update: {
    TableName: T.INVENTORY,
    Key: { stockKey: r.stockKey, rentalDate: r.rentalDate },
    UpdateExpression: expression,
    ConditionExpression: condition,
    ExpressionAttributeValues: { ':q': r.quantity, ':now': now },
  },
})

/** Turns a failed transaction into { reservationIndex } for the first stock row that ran out. */
function failedReservation(error, count) {
  if (error?.name !== 'TransactionCanceledException') return null
  const reasons = error.CancellationReasons || []
  const index = reasons.findIndex((reason, i) => i < count && reason?.Code === 'ConditionalCheckFailed')
  return index === -1 ? null : { reservationIndex: index }
}

module.exports = {
  MAX_ACTIONS,
  failedReservation,

  /**
   * ONE transaction: take stock for every (stockKey, date) AND write the order and its shop bookings.
   * Either everything is saved or nothing is, so two customers can never both get the last item.
   * reservations: [{ stockKey, rentalDate, quantity }]
   */
  async reserve({ reservations, order, bookings, now }) {
    const actions = [
      ...reservations.map((r) => stockUpdate(
        r,
        'SET reservedQuantity = reservedQuantity + :q, availableQuantity = availableQuantity - :q, updatedAt = :now',
        'attribute_exists(stockKey) AND availableQuantity >= :q',
        now
      )),
      { Put: { TableName: T.ORDERS, Item: order, ConditionExpression: 'attribute_not_exists(orderId)' } },
      ...bookings.map((b) => ({ Put: { TableName: T.SHOP_BOOKINGS, Item: b, ConditionExpression: 'attribute_not_exists(bookingKey)' } })),
    ]
    if (actions.length > MAX_ACTIONS) throw new Error('Too many writes for one transaction')
    try {
      await doc.send(new TransactWriteCommand({ TransactItems: actions, ClientRequestToken: order.orderId }))
    } catch (error) {
      const failed = failedReservation(error, reservations.length)
      if (failed) throw Object.assign(new Error('Stock ran out'), failed)
      throw error
    }
  },

  /**
   * ONE transaction: give the held stock back and mark the order and its bookings CANCELLED.
   * Fails (ConditionalCheckFailed) if the order is no longer PENDING, so stock is never released twice.
   */
  async release({ reservations, order, bookings, now, requirePaymentPending = false, fromStatus = 'PENDING', orderFromStatus = fromStatus, paymentStatusAfter, extraActions = [] }) {
    const actions = [
      ...reservations.map((r) => stockUpdate(
        r,
        'SET reservedQuantity = reservedQuantity - :q, availableQuantity = availableQuantity + :q, updatedAt = :now',
        'reservedQuantity >= :q',
        now
      )),
      {
        Update: {
          TableName: T.ORDERS,
          Key: { orderId: order.orderId },
          UpdateExpression: 'SET orderStatus = :c, updatedAt = :now' + (paymentStatusAfter ? ', paymentStatus = :ps' : ''),
          ConditionExpression: (orderFromStatus === fromStatus ? 'orderStatus = :f' : 'orderStatus = :of') + (requirePaymentPending ? ' AND paymentStatus = :p' : ''),
          ExpressionAttributeValues: { ':c': 'CANCELLED', ':p': 'PENDING', ':f': fromStatus, ...(orderFromStatus !== fromStatus ? { ':of': orderFromStatus } : {}), ':now': now, ...(paymentStatusAfter ? { ':ps': paymentStatusAfter } : {}) },
        },
      },
      ...bookings.map((b) => ({
        Update: {
          TableName: T.SHOP_BOOKINGS,
          Key: { shopId: b.shopId, bookingKey: b.bookingKey },
          UpdateExpression: 'SET bookingStatus = :c, updatedAt = :now',
          ConditionExpression: 'bookingStatus = :f',
          ExpressionAttributeValues: { ':c': 'CANCELLED', ':f': fromStatus, ':now': now },
        },
      })),
      ...extraActions,
    ]
    if (actions.length > MAX_ACTIONS) throw new Error('Too many writes for one transaction')
    await doc.send(new TransactWriteCommand({ TransactItems: actions }))
  },
}
