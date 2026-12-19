const T = require('../config/tables')
const { putItem, getItem } = require('../utils/db')

module.exports = {
  create: (user) => putItem(T.USERS, user, { ConditionExpression: 'attribute_not_exists(userId)' }),
  findById: (userId) => getItem(T.USERS, { userId }),
}
