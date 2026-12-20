const { TransactWriteCommand } = require('@aws-sdk/lib-dynamodb')
const T = require('../config/tables')
const { doc } = require('../utils/db')

module.exports = {
  /**
   * ONE transaction: payment PAID, order CONFIRMED + PAID, every booking CONFIRMED with its QR token.
   * Conditions make it safe to call twice (webhook and browser can both arrive): the second call fails.
   * qrTokens: { [shopBookingId]: token }
   */
  async confirm({ payment, order, bookings, gatewayPaymentId, signature, qrTokens, now }) {
    await doc.send(new TransactWriteCommand({
      TransactItems: [
        {
          Update: {
            TableName: T.ORDERS,
            Key: { orderId: order.orderId },
            UpdateExpression: 'SET orderStatus = :c, paymentStatus = :paid, paidAt = :now, paymentId = :pid, updatedAt = :now',
            ConditionExpression: 'orderStatus = :p AND paymentStatus = :p',
            ExpressionAttributeValues: { ':c': 'CONFIRMED', ':paid': 'PAID', ':p': 'PENDING', ':now': now, ':pid': payment.paymentId },
          },
        },
        {
          Update: {
            TableName: T.PAYMENTS,
            Key: { paymentId: payment.paymentId },
            UpdateExpression: 'SET #s = :paid, gatewayPaymentId = :g, gatewaySignature = :sig, paidAt = :now, updatedAt = :now',
            ConditionExpression: 'attribute_exists(paymentId) AND #s <> :paid',
            ExpressionAttributeNames: { '#s': 'status' },
            ExpressionAttributeValues: { ':paid': 'PAID', ':g': gatewayPaymentId, ':sig': signature || null, ':now': now },
          },
        },
        ...bookings.map((b) => ({
          Update: {
            TableName: T.SHOP_BOOKINGS,
            Key: { shopId: b.shopId, bookingKey: b.bookingKey },
            UpdateExpression: 'SET bookingStatus = :c, qrToken = :q, updatedAt = :now',
            ConditionExpression: 'bookingStatus = :p',
            ExpressionAttributeValues: { ':c': 'CONFIRMED', ':p': 'PENDING', ':q': qrTokens[b.shopBookingId], ':now': now },
          },
        })),
      ],
    }))
  },

  /** Update expression for the payment row of a refund, used as an extra action inside reservation.release. */
  refundPaymentAction: ({ paymentId, refundId, now }) => ({
    Update: {
      TableName: T.PAYMENTS,
      Key: { paymentId },
      UpdateExpression: 'SET #s = :r, refundId = :rid, refundedAt = :now, updatedAt = :now',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: { ':r': 'REFUNDED', ':rid': refundId, ':now': now },
    },
  }),
}
