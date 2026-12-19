const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, ScanCommand, QueryCommand, GetCommand, PutCommand } = require('@aws-sdk/lib-dynamodb')

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
})

/** Scan every page (fine for the small tables in this project; prefer Query for big ones). */
async function scanAll(params) {
  const items = []
  let ExclusiveStartKey
  do {
    const res = await doc.send(new ScanCommand({ ...params, ExclusiveStartKey }))
    items.push(...(res.Items || []))
    ExclusiveStartKey = res.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return items
}

async function queryAll(params) {
  const items = []
  let ExclusiveStartKey
  do {
    const res = await doc.send(new QueryCommand({ ...params, ExclusiveStartKey }))
    items.push(...(res.Items || []))
    ExclusiveStartKey = res.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return items
}

const getItem = async (TableName, Key) => (await doc.send(new GetCommand({ TableName, Key }))).Item
const putItem = (TableName, Item, extra = {}) => doc.send(new PutCommand({ TableName, Item, ...extra }))

module.exports = { doc, scanAll, queryAll, getItem, putItem }
