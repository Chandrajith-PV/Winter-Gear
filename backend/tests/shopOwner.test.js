const test = require('node:test')
const assert = require('node:assert')
const shopModel = require('../src/models/shop.model')
const cognitoModel = require('../src/models/cognito.model')
const s3Model = require('../src/models/s3.model')
const shopOwner = require('../src/services/shopOwner.service')
const upload = require('../src/services/upload.service')

const owner = { userId: 'user-1', username: 'user-1' }
const input = { shopName: 'Test Shop', address: 'Main Road, Lal Chowk', location: 'Srinagar', contact: '+91 9000000000', images: [] }

let db, groups
test.beforeEach(() => {
  db = []
  groups = []
  shopModel.findByOwner = async (id) => db.find((s) => s.ownerId === id)
  shopModel.create = async (s) => { db.push(s) }
  shopModel.update = async (id, f) => Object.assign(db.find((s) => s.shopId === id), f)
  cognitoModel.addUserToGroup = async (u, g) => { groups.push([u, g]) }
  s3Model.createUploadUrl = async (key) => `https://signed.example/${key}`
  s3Model.publicUrl = (key) => `https://bucket.s3.ap-southeast-2.amazonaws.com/${key}`
  s3Model.publicUrlPrefix = () => 'https://bucket.s3.'
})

test('registers a shop as PENDING, owned by the caller, and adds SHOP_OWNER role', async () => {
  const shop = await shopOwner.registerShop(owner, input)
  assert.strictEqual(shop.approvalStatus, 'PENDING')
  assert.strictEqual(shop.ownerId, 'user-1')
  assert.match(shop.shopId, /^S[0-9A-F]{8}$/)
  assert.deepStrictEqual(groups, [['user-1', 'SHOP_OWNER']])
})

test('a user cannot register two shops', async () => {
  await shopOwner.registerShop(owner, input)
  await assert.rejects(() => shopOwner.registerShop(owner, input), /already registered/)
})

test('rejects invalid input', async () => {
  for (const bad of [{ shopName: '' }, { location: 'Delhi' }, { contact: 'abc' }, { address: 'x' }, { images: new Array(6).fill('https://bucket.s3.x/a.jpg') }, { images: ['https://evil.com/a.jpg'] }]) {
    await assert.rejects(() => shopOwner.registerShop(owner, { ...input, ...bad }), (e) => e.statusCode === 400)
  }
})

test('owner can only read and edit their own shop', async () => {
  await shopOwner.registerShop(owner, input)
  await assert.rejects(() => shopOwner.getMyShop({ userId: 'someone-else' }), /not registered/)
  const updated = await shopOwner.updateMyShop(owner, { ...input, shopName: 'Renamed' })
  assert.strictEqual(updated.shopName, 'Renamed')
})

test('editing a rejected shop resubmits it for review', async () => {
  const shop = await shopOwner.registerShop(owner, input)
  shop.approvalStatus = 'REJECTED'
  const updated = await shopOwner.updateMyShop(owner, input)
  assert.strictEqual(updated.approvalStatus, 'PENDING')
})

test('presign: validates kind, type and size, builds a user-scoped key', async () => {
  const ok = await upload.presignUpload(owner, { kind: 'shop', contentType: 'image/png', size: 1000 })
  assert.match(ok.key, /^shop\/user-1\/[0-9a-f-]{36}\.png$/)
  assert.ok(ok.uploadUrl.startsWith('https://signed.example/'))
  for (const bad of [{ kind: 'x' }, { contentType: 'application/pdf' }, { size: 6 * 1024 * 1024 }, { size: 0 }]) {
    await assert.rejects(() => upload.presignUpload(owner, { kind: 'shop', contentType: 'image/png', size: 1000, ...bad }), (e) => e.statusCode === 400)
  }
})
