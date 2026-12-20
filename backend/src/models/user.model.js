const T = require('../config/tables')
const { putItem, getItem, scanAll, updateItem } = require('../utils/db')

module.exports = {
  create: (user) => putItem(T.USERS, user, { ConditionExpression: 'attribute_not_exists(userId)' }),
  findById: (userId) => getItem(T.USERS, { userId }),
  findAll: () => scanAll({ TableName: T.USERS }),
  update: (userId, fields) => updateItem(T.USERS, { userId }, fields),
}
