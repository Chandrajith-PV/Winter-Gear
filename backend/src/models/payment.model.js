const T = require('../config/tables')
const { getItem, queryAll, scanAll, putItem, updateItem } = require('../utils/db')

module.exports = {
  create: (payment) => putItem(T.PAYMENTS, payment, { ConditionExpression: 'attribute_not_exists(paymentId)' }),
  findById: (paymentId) => getItem(T.PAYMENTS, { paymentId }),
  update: (paymentId, fields) => updateItem(T.PAYMENTS, { paymentId }, fields),
  findByOrder: (orderId) =>
    queryAll({
      TableName: T.PAYMENTS,
      IndexName: 'OrderPaymentsIndex',
      KeyConditionExpression: 'orderId = :o',
      ExpressionAttributeValues: { ':o': orderId },
    }),
  /** The webhook only knows the gateway's order id. A scan is fine at this project's size. */
  findByGatewayOrder: async (gatewayOrderId) =>
    (await scanAll({ TableName: T.PAYMENTS, FilterExpression: 'gatewayOrderId = :g', ExpressionAttributeValues: { ':g': gatewayOrderId } }))[0],
  findAll: () => scanAll({ TableName: T.PAYMENTS }),
}
