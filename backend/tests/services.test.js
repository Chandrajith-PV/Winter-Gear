const test = require('node:test')
const assert = require('node:assert')
const shopModel = require('../src/models/shop.model')
const productModel = require('../src/models/product.model')
const { listShops, getShop } = require('../src/services/shop.service')
const { listProducts, getProduct } = require('../src/services/product.service')
const seed = require('../../shared/seed-data.json')

// Replace the data-access layer with seed data: tests need no AWS.
shopModel.findApproved = async () => seed.shops.filter((s) => s.approvalStatus === 'APPROVED')
shopModel.findById = async (id) => seed.shops.find((s) => s.shopId === id)
productModel.findAll = async () => seed.products
productModel.findByShop = async (id) => seed.products.filter((p) => p.shopId === id)
productModel.findByCategory = async (c) => seed.products.filter((p) => p.category === c)
productModel.findById = async (id) => seed.products.find((p) => p.productId === id)

test('lists only approved shops', async () => {
  const shops = await listShops()
  assert.ok(shops.length > 0)
  assert.ok(shops.every((s) => s.approvalStatus === 'APPROVED'))
})

test('filters shops by location and text', async () => {
  assert.deepStrictEqual((await listShops({ location: 'srinagar' })).map((s) => s.shopId).sort(), ['S101', 'S105'])
  assert.strictEqual((await listShops({ q: 'gulmarg' })).length, 1)
})

test('pending shop is hidden', async () => {
  await assert.rejects(() => getShop('S106'), /not found/i)
})

test('products: active only, hides pending shops, filters', async () => {
  const all = await listProducts()
  assert.ok(all.every((p) => p.status === 'ACTIVE'))
  assert.ok((await listProducts({ category: 'Boots' })).every((p) => p.category === 'Boots'))
  assert.ok((await listProducts({ shopId: 'S102' })).every((p) => p.shopId === 'S102'))
  assert.ok((await listProducts({ q: 'goggles' })).length >= 2)
})

test('inactive product is not found', async () => {
  await assert.rejects(() => getProduct('P114'), /not found/i)
})
