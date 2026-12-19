const test = require('node:test')
const assert = require('node:assert')
const shopModel = require('../src/models/shop.model')
const productModel = require('../src/models/ownerProduct.model')
const inventoryModel = require('../src/models/inventory.model')
const inventory = require('../src/services/inventory.service')
const controller = require('../src/controllers/inventory.controller')

const owner = { userId: 'user-1' }
const other = { userId: 'user-2' }
const KEY = 'SHOP#S1#PRODUCT#P1#SIZE#8'

let shops, products, table, writes
test.beforeEach(() => {
  shops = [{ shopId: 'S1', ownerId: 'user-1' }, { shopId: 'S2', ownerId: 'user-2' }]
  products = [
    { productId: 'P1', shopId: 'S1', sizes: ['7', '8'] },
    { productId: 'P2', shopId: 'S2', sizes: ['8'] },
  ]
  table = new Map() // "stockKey|date" -> record
  writes = [] // each call to putMany
  shopModel.findByOwner = async (id) => shops.find((s) => s.ownerId === id)
  productModel.findById = async (id) => products.find((p) => p.productId === id)
  inventoryModel.findRange = async (key, from, to) =>
    [...table.values()].filter((r) => r.stockKey === key && r.rentalDate >= from && r.rentalDate <= to).sort((a, b) => a.rentalDate.localeCompare(b.rentalDate))
  inventoryModel.putMany = async (items) => {
    writes.push(items)
    for (const i of items) table.set(`${i.stockKey}|${i.rentalDate}`, i)
  }
})

const rec = (date, o = {}) => {
  const r = { stockKey: KEY, rentalDate: date, totalQuantity: 10, reservedQuantity: 0, rentedQuantity: 0, availableQuantity: 10, updatedAt: 'old', ...o }
  table.set(`${r.stockKey}|${date}`, r)
  return r
}
const line = { productId: 'P1', size: '8' }
const get = (date) => table.get(`${KEY}|${date}`)

test('setStock writes one record per date with the exact Inventory format', async () => {
  const res = await inventory.setStock(owner, { ...line, from: '2026-12-30', to: '2027-01-02', quantity: 5 })
  assert.deepStrictEqual(res, { stockKey: KEY, productId: 'P1', size: '8', from: '2026-12-30', to: '2027-01-02', days: 4, totalQuantity: 5 })
  const items = writes[0]
  assert.deepStrictEqual(items.map((i) => i.rentalDate), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']) // crosses a year end
  for (const i of items) {
    assert.deepStrictEqual(Object.keys(i).sort(), ['availableQuantity', 'rentalDate', 'rentedQuantity', 'reservedQuantity', 'stockKey', 'totalQuantity', 'updatedAt'])
    assert.strictEqual(i.stockKey, KEY)
    assert.strictEqual(i.totalQuantity, 5)
    assert.strictEqual(i.reservedQuantity, 0)
    assert.strictEqual(i.rentedQuantity, 0)
    assert.strictEqual(i.availableQuantity, 5)
    assert.ok(!Number.isNaN(Date.parse(i.updatedAt)))
  }
})

test('setStock handles leap days and a single day', async () => {
  await inventory.setStock(owner, { ...line, from: '2028-02-28', to: '2028-03-01', quantity: 1 })
  assert.deepStrictEqual(writes[0].map((i) => i.rentalDate), ['2028-02-28', '2028-02-29', '2028-03-01'])
  await inventory.setStock(owner, { ...line, from: '2026-12-25', to: '2026-12-25', quantity: 2 })
  assert.strictEqual(writes[1].length, 1)
})

test('setStock allows exactly 366 days and rejects 367', async () => {
  const ok = await inventory.setStock(owner, { ...line, from: '2027-01-01', to: '2027-12-31', quantity: 1 }) // 365 days
  assert.strictEqual(ok.days, 365)
  const leap = await inventory.setStock(owner, { ...line, from: '2028-01-01', to: '2028-12-31', quantity: 1 }) // 366 days
  assert.strictEqual(leap.days, 366)
  await assert.rejects(() => inventory.setStock(owner, { ...line, from: '2028-01-01', to: '2029-01-01', quantity: 1 }), (e) => e.statusCode === 400 && /366/.test(e.message))
})

test('setStock keeps reserved and rented and recomputes available', async () => {
  rec('2026-12-20', { totalQuantity: 10, reservedQuantity: 3, rentedQuantity: 2, availableQuantity: 5 })
  await inventory.setStock(owner, { ...line, from: '2026-12-19', to: '2026-12-21', quantity: 8 })
  assert.deepStrictEqual(
    [get('2026-12-19'), get('2026-12-20'), get('2026-12-21')].map((r) => [r.totalQuantity, r.reservedQuantity, r.rentedQuantity, r.availableQuantity]),
    [[8, 0, 0, 8], [8, 3, 2, 3], [8, 0, 0, 8]]
  )
})

test('setStock rejects a total below reserved + rented and changes nothing', async () => {
  rec('2026-12-20', { totalQuantity: 10, reservedQuantity: 3, rentedQuantity: 2, availableQuantity: 5 })
  await assert.rejects(() => inventory.setStock(owner, { ...line, from: '2026-12-19', to: '2026-12-21', quantity: 4 }), (e) => e.statusCode === 409 && /2026-12-20/.test(e.message))
  assert.strictEqual(writes.length, 0)
  assert.strictEqual(get('2026-12-19'), undefined)
  await inventory.setStock(owner, { ...line, from: '2026-12-20', to: '2026-12-20', quantity: 5 }) // exactly reserved + rented is fine
  assert.strictEqual(get('2026-12-20').availableQuantity, 0)
  await inventory.setStock(owner, { ...line, from: '2026-12-22', to: '2026-12-22', quantity: 0 }) // zero is allowed when nothing is held
  assert.strictEqual(get('2026-12-22').totalQuantity, 0)
})

test('setStock validates quantity and dates', async () => {
  const base = { ...line, from: '2026-12-20', to: '2026-12-21', quantity: 5 }
  for (const bad of [
    { quantity: -1 }, { quantity: 1.5 }, { quantity: '5' }, { quantity: undefined }, { quantity: 10001 },
    { from: '2026-13-01' }, { from: '2026-02-30' }, { from: '20-12-2026' }, { from: undefined }, { to: 'tomorrow' },
    { from: '2026-12-22' }, // end before start
  ]) {
    await assert.rejects(() => inventory.setStock(owner, { ...base, ...bad }), (e) => e.statusCode === 400, JSON.stringify(bad))
  }
  assert.strictEqual(writes.length, 0)
})

test('stock is only for the caller\'s own products and offered sizes', async () => {
  const input = { from: '2026-12-20', to: '2026-12-21', quantity: 5 }
  await assert.rejects(() => inventory.setStock(owner, { ...input, productId: 'P2', size: '8' }), (e) => e.statusCode === 404) // other shop's product
  await assert.rejects(() => inventory.setStock(other, { ...input, ...line }), (e) => e.statusCode === 404)
  await assert.rejects(() => inventory.setStock({ userId: 'nobody' }, { ...input, ...line }), (e) => e.statusCode === 404)
  await assert.rejects(() => inventory.setStock(owner, { ...input, productId: 'NOPE', size: '8' }), (e) => e.statusCode === 404)
  await assert.rejects(() => inventory.setStock(owner, { ...input, productId: 'P1', size: '12' }), (e) => e.statusCode === 400)
  await assert.rejects(() => inventory.getStock(owner, { productId: 'P2', size: '8', from: '2026-12-20', to: '2026-12-21' }), (e) => e.statusCode === 404)
  await assert.rejects(() => inventory.markDamaged(owner, { productId: 'P2', size: '8', from: '2026-12-20', to: '2026-12-21', quantity: 1 }), (e) => e.statusCode === 404)
  assert.strictEqual(writes.length, 0)
})

test('the stock key always uses the caller\'s shop, never one from the request', async () => {
  await inventory.setStock(owner, { ...line, shopId: 'S2', from: '2026-12-20', to: '2026-12-20', quantity: 5 })
  assert.strictEqual(writes[0][0].stockKey, 'SHOP#S1#PRODUCT#P1#SIZE#8')
})

test('getStock returns only the records in range, for that size', async () => {
  rec('2026-12-19'); rec('2026-12-20'); rec('2026-12-22')
  rec('2026-12-20', { stockKey: 'SHOP#S1#PRODUCT#P1#SIZE#7' })
  const res = await inventory.getStock(owner, { ...line, from: '2026-12-20', to: '2026-12-21' })
  assert.strictEqual(res.stockKey, KEY)
  assert.deepStrictEqual(res.items.map((r) => r.rentalDate), ['2026-12-20'])
  await assert.rejects(() => inventory.getStock(owner, { ...line, from: '2026-12-20' }), (e) => e.statusCode === 400)
})

test('markDamaged reduces total and available by N and keeps reserved and rented', async () => {
  rec('2026-12-20', { totalQuantity: 10, reservedQuantity: 2, rentedQuantity: 1, availableQuantity: 7 })
  rec('2026-12-21', { totalQuantity: 10, availableQuantity: 10 })
  const res = await inventory.markDamaged(owner, { ...line, from: '2026-12-20', to: '2026-12-21', quantity: 3 })
  assert.strictEqual(res.removed, 3)
  assert.deepStrictEqual([get('2026-12-20').totalQuantity, get('2026-12-20').availableQuantity, get('2026-12-20').reservedQuantity, get('2026-12-20').rentedQuantity], [7, 4, 2, 1])
  assert.deepStrictEqual([get('2026-12-21').totalQuantity, get('2026-12-21').availableQuantity], [7, 7])
})

test('markDamaged can use up all free stock but never go below reserved + rented', async () => {
  rec('2026-12-20', { totalQuantity: 10, reservedQuantity: 4, rentedQuantity: 3, availableQuantity: 3 })
  rec('2026-12-21', { totalQuantity: 10, reservedQuantity: 0, rentedQuantity: 0, availableQuantity: 10 })
  await assert.rejects(() => inventory.markDamaged(owner, { ...line, from: '2026-12-20', to: '2026-12-21', quantity: 4 }), (e) => e.statusCode === 409 && /2026-12-20/.test(e.message))
  assert.strictEqual(writes.length, 0) // the free date was not touched either
  assert.strictEqual(get('2026-12-21').totalQuantity, 10)
  await inventory.markDamaged(owner, { ...line, from: '2026-12-20', to: '2026-12-21', quantity: 3 })
  assert.strictEqual(get('2026-12-20').totalQuantity, 7)
  assert.strictEqual(get('2026-12-20').availableQuantity, 0)
})

test('markDamaged needs stock on every date in the range and a valid quantity', async () => {
  rec('2026-12-20')
  await assert.rejects(() => inventory.markDamaged(owner, { ...line, from: '2026-12-20', to: '2026-12-22', quantity: 1 }), (e) => e.statusCode === 400 && /2026-12-21/.test(e.message))
  for (const quantity of [0, -2, 1.2, '1', undefined]) {
    await assert.rejects(() => inventory.markDamaged(owner, { ...line, from: '2026-12-20', to: '2026-12-20', quantity }), (e) => e.statusCode === 400)
  }
  assert.strictEqual(writes.length, 0)
})

test('controllers are for SHOP_OWNER only', async () => {
  const event = (role) => ({
    requestContext: { authorizer: { jwt: { claims: { sub: 'user-1', 'cognito:groups': role } } } },
    queryStringParameters: { ...line, from: '2026-12-20', to: '2026-12-21' },
    body: JSON.stringify({ ...line, from: '2026-12-20', to: '2026-12-21', quantity: 5 }),
  })
  for (const fn of [controller.set, controller.get, controller.damaged]) {
    assert.strictEqual((await fn(event('CUSTOMER'))).statusCode, 403)
  }
  assert.strictEqual((await controller.set(event('SHOP_OWNER'))).statusCode, 200)
  assert.strictEqual((await controller.get(event('SHOP_OWNER'))).statusCode, 200)
})

test('putMany sends chunks of at most 25 and retries unprocessed items', async () => {
  // Real model, stubbed DynamoDB client
  delete require.cache[require.resolve('../src/models/inventory.model')]
  const dbUtils = require('../src/utils/db')
  const sent = []
  const realSend = dbUtils.doc.send
  dbUtils.doc.send = async (cmd) => {
    const reqs = Object.values(cmd.input.RequestItems)[0]
    sent.push(reqs.length)
    // the very first call leaves 2 items unprocessed
    if (sent.length === 1) return { UnprocessedItems: { [Object.keys(cmd.input.RequestItems)[0]]: reqs.slice(0, 2) } }
    return {}
  }
  try {
    const real = require('../src/models/inventory.model')
    await real.putMany(Array.from({ length: 60 }, (_, i) => ({ stockKey: 'k', rentalDate: String(i) })))
    assert.deepStrictEqual(sent, [25, 2, 25, 10])
  } finally {
    dbUtils.doc.send = realSend
    delete require.cache[require.resolve('../src/models/inventory.model')]
  }
})
