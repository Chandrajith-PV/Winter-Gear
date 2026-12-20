const T = require('../config/tables')
const { getItem, queryAll, scanAll, updateItem } = require('../utils/db')

module.exports = {
  findById: (orderId) => getItem(T.ORDERS, { orderId }),
  findAll: () => scanAll({ TableName: T.ORDERS }),
  update: (orderId, fields) => updateItem(T.ORDERS, { orderId }, fields),

  /** A customer's orders, newest first (CustomerOrdersIndex). */
  findByCustomer: (customerId) =>
    queryAll({
      TableName: T.ORDERS,
      IndexName: 'CustomerOrdersIndex',
      KeyConditionExpression: 'customerId = :c',
      ExpressionAttributeValues: { ':c': customerId },
      ScanIndexForward: false,
    }),

  /** Orders still waiting for payment whose 15-minute hold has run out. A scan is fine at this project's size. */
  findExpiredPending: (nowISO) =>
    scanAll({
      TableName: T.ORDERS,
      FilterExpression: 'orderStatus = :o AND paymentStatus = :p AND reservationExpiresAt < :n',
      ExpressionAttributeValues: { ':o': 'PENDING', ':p': 'PENDING', ':n': nowISO },
    }),
}
