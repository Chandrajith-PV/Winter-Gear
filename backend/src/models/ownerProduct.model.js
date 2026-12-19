const T = require('../config/tables')
const { queryAll, getItem, putItem, updateItem } = require('../utils/db')

// Product writes for shop owners. Data access only: ownership and validation live in the service.
module.exports = {
  // All products of a shop (any status), using the ShopProductsIndex GSI.
  findByShop: (shopId) =>
    queryAll({
      TableName: T.PRODUCTS,
      IndexName: 'ShopProductsIndex',
      KeyConditionExpression: 'shopId = :s',
      ExpressionAttributeValues: { ':s': shopId },
    }),
  findById: (productId) => getItem(T.PRODUCTS, { productId }),
  create: (product) => putItem(T.PRODUCTS, product, { ConditionExpression: 'attribute_not_exists(productId)' }),
  update: (productId, fields) => updateItem(T.PRODUCTS, { productId }, fields),
}
