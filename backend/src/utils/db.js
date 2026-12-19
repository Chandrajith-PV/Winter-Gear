const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, ScanCommand, QueryCommand, GetCommand, PutCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb')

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

/** Updates only the given fields of an existing item and returns the new item. */
async function updateItem(TableName, Key, fields) {
  const names = Object.keys(fields)
  const res = await doc.send(
    new UpdateCommand({
      TableName,
      Key,
      UpdateExpression: 'SET ' + names.map((n, i) => `#f${i} = :v${i}`).join(', '),
      ExpressionAttributeNames: Object.fromEntries(names.map((n, i) => [`#f${i}`, n])),
      ExpressionAttributeValues: Object.fromEntries(names.map((n, i) => [`:v${i}`, fields[n]])),
      ConditionExpression: `attribute_exists(${Object.keys(Key)[0]})`,
      ReturnValues: 'ALL_NEW',
    })
  )
  return res.Attributes
}

module.exports = { doc, scanAll, queryAll, getItem, putItem, updateItem }
