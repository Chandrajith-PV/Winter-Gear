const test = require('node:test')
const assert = require('node:assert')
const shopModel = require('../src/models/shop.model')
const productModel = require('../src/models/ownerProduct.model')
const s3Model = require('../src/models/s3.model')
const service = require('../src/services/ownerProduct.service')
const controller = require('../src/controllers/ownerProduct.controller')

const owner = { userId: 'user-1' }
const other = { userId: 'user-2' }
const valid = {
  name: 'Snow Boots',
  category: 'Boots',
  description: 'Warm and waterproof',
  images: ['https://bucket.s3.ap-southeast-2.amazonaws.com/product/user-1/a.jpg'],
  sizes: ['7', '8', '9'],
  rentalPricePerDay: 250,
  securityDeposit: 1000,
}

let shops, products
test.beforeEach(() => {
  shops = [
    { shopId: 'S1', ownerId: 'user-1', approvalStatus: 'PENDING' }, // pending shops may add products
    { shopId: 'S2', ownerId: 'user-2', approvalStatus: 'APPROVED' },
  ]
  products = []
  shopModel.findByOwner = async (id) => shops.find((s) => s.ownerId === id)
  productModel.findByShop = async (shopId) => products.filter((p) => p.shopId === shopId)
  productModel.findById = async (id) => products.find((p) => p.productId === id)
  productModel.create = async (p) => { products.push(p) }
  productModel.update = async (id, f) => Object.assign(products.find((p) => p.productId === id), f)
  s3Model.publicUrlPrefix = () => 'https://bucket.s3.'
})

test('creates an ACTIVE product in the caller\'s own shop with a P + 8 hex id', async () => {
  const p = await service.createProduct(owner, { ...valid, shopId: 'S2' }) // a shopId in the body is ignored
  assert.match(p.productId, /^P[0-9A-F]{8}$/)
  assert.strictEqual(p.shopId, 'S1')
  assert.strictEqual(p.status, 'ACTIVE')
  assert.deepStrictEqual(Object.keys(p).sort(), ['category', 'description', 'images', 'name', 'productId', 'rentalPricePerDay', 'securityDeposit', 'shopId', 'sizes', 'status'])
})

test('a user without a shop cannot create products', async () => {
  await assert.rejects(() => service.createProduct({ userId: 'nobody' }, valid), (e) => e.statusCode === 404)
})

test('rejects invalid product input', async () => {
  const bad = [
    { name: 'x' },
    { name: 'x'.repeat(81) },
    { category: 'Hats' },
    { description: 'x'.repeat(501) },
    { sizes: [] },
    { sizes: new Array(11).fill(0).map((_, i) => String(i)) },
    { sizes: ['7', ''] },
    { sizes: ['7', 8] },
    { sizes: ['7', '7'] },
    { sizes: 'S' },
    { rentalPricePerDay: 0 },
    { rentalPricePerDay: -5 },
    { rentalPricePerDay: '250' },
    { rentalPricePerDay: Infinity },
    { securityDeposit: -1 },
    { securityDeposit: 'a lot' },
    { images: new Array(5).fill('https://bucket.s3.ap-southeast-2.amazonaws.com/product/a.jpg') },
    { images: ['https://evil.com/a.jpg'] },
    { images: [42] },
    { status: 'DELETED' },
  ]
  for (const b of bad) {
    await assert.rejects(() => service.createProduct(owner, { ...valid, ...b }), (e) => e.statusCode === 400, JSON.stringify(b))
  }
  assert.strictEqual(products.length, 0)
})

test('accepts the edge values: 2-char name, 10 sizes, 4 images, 500-char description, deposit 0', async () => {
  const p = await service.createProduct(owner, {
    ...valid,
    name: 'ab',
    description: 'x'.repeat(500),
    sizes: Array.from({ length: 10 }, (_, i) => String(i + 1)),
    images: new Array(4).fill('https://bucket.s3.ap-southeast-2.amazonaws.com/product/a.jpg'),
    securityDeposit: 0,
  })
  assert.strictEqual(p.sizes.length, 10)
  assert.strictEqual(p.securityDeposit, 0)
})

test('lists only my shop\'s products, including inactive ones', async () => {
  const mine = await service.createProduct(owner, valid)
  await service.deactivateProduct(owner, mine.productId)
  await service.createProduct(other, valid)
  const list = await service.listMine(owner)
  assert.strictEqual(list.length, 1)
  assert.strictEqual(list[0].status, 'INACTIVE')
})

test('owner can edit their product; an edit without status keeps the current status', async () => {
  const p = await service.createProduct(owner, valid)
  await service.deactivateProduct(owner, p.productId)
  const edited = await service.updateProduct(owner, p.productId, { ...valid, name: 'Renamed' })
  assert.strictEqual(edited.name, 'Renamed')
  assert.strictEqual(edited.status, 'INACTIVE')
  const back = await service.updateProduct(owner, p.productId, { ...valid, status: 'ACTIVE' })
  assert.strictEqual(back.status, 'ACTIVE')
})

test('an owner cannot edit or delete another shop\'s product', async () => {
  const theirs = await service.createProduct(other, valid)
  await assert.rejects(() => service.updateProduct(owner, theirs.productId, { ...valid, name: 'Hijacked' }), (e) => e.statusCode === 404)
  await assert.rejects(() => service.deactivateProduct(owner, theirs.productId), (e) => e.statusCode === 404)
  assert.strictEqual(products[0].name, 'Snow Boots')
  assert.strictEqual(products[0].status, 'ACTIVE')
})

test('unknown product id is 404', async () => {
  await assert.rejects(() => service.updateProduct(owner, 'PDEADBEEF', valid), (e) => e.statusCode === 404)
  await assert.rejects(() => service.deactivateProduct(owner, undefined), (e) => e.statusCode === 404)
})

test('delete is a soft delete: the product stays, as INACTIVE', async () => {
  const p = await service.createProduct(owner, valid)
  const res = await service.deactivateProduct(owner, p.productId)
  assert.strictEqual(res.status, 'INACTIVE')
  assert.strictEqual(products.length, 1)
})

test('controllers are for SHOP_OWNER only', async () => {
  const event = (role) => ({
    requestContext: { authorizer: { jwt: { claims: { sub: 'user-1', 'cognito:groups': role } } } },
    pathParameters: { productId: 'PDEADBEEF' },
    body: JSON.stringify(valid),
  })
  for (const fn of [controller.listMine, controller.create, controller.update, controller.remove]) {
    assert.strictEqual((await fn(event('CUSTOMER'))).statusCode, 403)
    assert.strictEqual((await fn({ requestContext: {} })).statusCode, 403)
  }
  assert.strictEqual((await controller.listMine(event('SHOP_OWNER'))).statusCode, 200)
  assert.strictEqual((await controller.create(event('SHOP_OWNER'))).statusCode, 201)
})
