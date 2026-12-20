const T = require('../config/tables')
const { queryAll, scanAll, updateItem } = require('../utils/db')

module.exports = {
  findAll: () => scanAll({ TableName: T.SHOP_BOOKINGS }),
  findById: async (shopBookingId) => (await scanAll({ TableName: T.SHOP_BOOKINGS, FilterExpression: 'shopBookingId = :b', ExpressionAttributeValues: { ':b': shopBookingId } }))[0],
  update: (booking, fields) => updateItem(T.SHOP_BOOKINGS, { shopId: booking.shopId, bookingKey: booking.bookingKey }, fields),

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
