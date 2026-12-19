const T = require('../config/tables')
const { scanAll, getItem } = require('../utils/db')

module.exports = {
  findApproved: () =>
    scanAll({
      TableName: T.SHOP,
      FilterExpression: 'approvalStatus = :a',
      ExpressionAttributeValues: { ':a': 'APPROVED' },
    }),
  findById: (shopId) => getItem(T.SHOP, { shopId }),
}
