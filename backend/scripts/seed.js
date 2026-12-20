// Loads shared/seed-data.json into the deployed DynamoDB tables.
//   cd backend && npm install && AWS_REGION=ap-southeast-2 STAGE=dev npm run seed
const path = require('path')
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, BatchWriteCommand } = require('@aws-sdk/lib-dynamodb')
const seed = require(path.join(__dirname, '../../shared/seed-data.json'))

const stage = process.env.STAGE || 'dev'
const region = process.env.AWS_REGION || 'ap-southeast-2'
const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region }))

async function load(table, items) {
  const TableName = `wintergear-${stage}-${table}`
  for (let i = 0; i < items.length; i += 25) {
    await doc.send(new BatchWriteCommand({ RequestItems: { [TableName]: items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })) } }))
  }
  console.log(`Loaded ${items.length} items into ${TableName}`)
}

;(async () => {
  await load('Shop', seed.shops)
  await load('Products', seed.products)
})().catch((e) => { console.error(e); process.exit(1) })
