const T = require('../config/tables')
const { scanAll, queryAll, getItem, putItem, updateItem } = require('../utils/db')

module.exports = {
  findApproved: () =>
    scanAll({
      TableName: T.SHOP,
      FilterExpression: 'approvalStatus = :a',
      ExpressionAttributeValues: { ':a': 'APPROVED' },
    }),
  findAll: () => scanAll({ TableName: T.SHOP }),
  findById: (shopId) => getItem(T.SHOP, { shopId }),
  create: (shop) => putItem(T.SHOP, shop, { ConditionExpression: 'attribute_not_exists(shopId)' }),
  update: (shopId, fields) => updateItem(T.SHOP, { shopId }, fields),
  // A user owns at most one shop. Uses the OwnerIndex GSI.
  findByOwner: async (ownerId) =>
    (
      await queryAll({
        TableName: T.SHOP,
        IndexName: 'OwnerIndex',
        KeyConditionExpression: 'ownerId = :o',
        ExpressionAttributeValues: { ':o': ownerId },
      })
    )[0],
}
