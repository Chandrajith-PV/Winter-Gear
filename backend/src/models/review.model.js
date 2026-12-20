const T = require('../config/tables')
const { putItem, queryAll } = require('../utils/db')
module.exports = {
  create: (review) => putItem(T.REVIEWS, review, { ConditionExpression: 'attribute_not_exists(reviewId)' }),
  findByShop: (shopId) => queryAll({ TableName: T.REVIEWS, IndexName: 'ShopReviewsIndex', KeyConditionExpression: 'shopId = :s', ExpressionAttributeValues: { ':s': shopId } }),
  findByProduct: (productId) => queryAll({ TableName: T.REVIEWS, IndexName: 'ProductReviewsIndex', KeyConditionExpression: 'productId = :p', ExpressionAttributeValues: { ':p': productId } }),
}
