const T = require('../config/tables')
const { queryAll } = require('../utils/db')

module.exports = {
  /** Every shop booking of one order (OrderBookingsIndex). */
  findByOrder: (orderId) =>
    queryAll({
      TableName: T.SHOP_BOOKINGS,
      IndexName: 'OrderBookingsIndex',
      KeyConditionExpression: 'orderId = :o',
      ExpressionAttributeValues: { ':o': orderId },
    }),

  /** A customer's bookings, newest first (CustomerBookingsIndex, sorted by createdAtShopBookingId). */
  findByCustomer: (customerId) =>
    queryAll({
      TableName: T.SHOP_BOOKINGS,
      IndexName: 'CustomerBookingsIndex',
      KeyConditionExpression: 'customerId = :c',
      ExpressionAttributeValues: { ':c': customerId },
      ScanIndexForward: false,
    }),
}
