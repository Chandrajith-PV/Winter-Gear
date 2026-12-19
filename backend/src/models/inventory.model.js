const { BatchWriteCommand } = require('@aws-sdk/lib-dynamodb')
const T = require('../config/tables')
const { doc, queryAll } = require('../utils/db')

const CHUNK = 25 // DynamoDB BatchWriteItem limit
const MAX_RETRIES = 5
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

module.exports = {
  CHUNK,

  /** Every date record of one stock key between two dates (inclusive), oldest first. */
  findRange: (stockKey, from, to) =>
    queryAll({
      TableName: T.INVENTORY,
      KeyConditionExpression: 'stockKey = :k AND rentalDate BETWEEN :f AND :t',
      ExpressionAttributeValues: { ':k': stockKey, ':f': from, ':t': to },
    }),

  /** Writes (creates or replaces) date records in chunks of 25, retrying anything DynamoDB did not process. */
  async putMany(items) {
    for (let i = 0; i < items.length; i += CHUNK) {
      let requests = items.slice(i, i + CHUNK).map((Item) => ({ PutRequest: { Item } }))
      let attempt = 0
      while (requests.length) {
        const res = await doc.send(new BatchWriteCommand({ RequestItems: { [T.INVENTORY]: requests } }))
        requests = res.UnprocessedItems?.[T.INVENTORY] || []
        if (requests.length) {
          if (++attempt > MAX_RETRIES) throw new Error('Could not write all stock records')
          await sleep(50 * 2 ** attempt)
        }
      }
    }
  },
}
