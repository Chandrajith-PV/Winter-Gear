const T = require('../config/tables')
const { scanAll, queryAll, getItem } = require('../utils/db')

module.exports = {
  findAll: () => scanAll({ TableName: T.PRODUCTS }),
  findByShop: (shopId) =>
    queryAll({
      TableName: T.PRODUCTS,
      IndexName: 'ShopProductsIndex',
      KeyConditionExpression: 'shopId = :s',
      ExpressionAttributeValues: { ':s': shopId },
    }),
  findByCategory: (category) =>
    queryAll({
      TableName: T.PRODUCTS,
      IndexName: 'CategoryIndex',
      KeyConditionExpression: 'category = :c',
      ExpressionAttributeValues: { ':c': category },
    }),
  findById: (productId) => getItem(T.PRODUCTS, { productId }),
}
