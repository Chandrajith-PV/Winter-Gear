const test = require('node:test')
const assert = require('node:assert/strict')
const productModel = require('../src/models/product.model')
const shopModel = require('../src/models/shop.model')
const inventoryModel = require('../src/models/inventory.model')
const availability = require('../src/services/availability.service')

let products, shops, stock, writes
const future = (days = 0) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  const d = new Date(Date.UTC(Number(v.year), Number(v.month) - 1, Number(v.day) + days))
  return d.toISOString().slice(0, 10)
}
const input = (overrides = {}) => ({ productId: 'P1', size: '8', quantity: 1, startDate: future(), endDate: future(2), ...overrides })
const key = 'SHOP#S1#PRODUCT#P1#SIZE#8'

test.beforeEach(() => {
  products = [{ productId: 'P1', shopId: 'S1', sizes: ['7', '8'], status: 'ACTIVE' }]
  shops = [{ shopId: 'S1', approvalStatus: 'APPROVED' }]
  stock = new Map()
  writes = 0
  productModel.findById = async (id) => products.find((p) => p.productId === id)
  shopModel.findById = async (id) => shops.find((s) => s.shopId === id)
  inventoryModel.findRange = async (stockKey, from, to) => [...stock.values()].filter((r) => r.stockKey === stockKey && r.rentalDate >= from && r.rentalDate <= to)
  inventoryModel.putMany = async () => { writes++ }
})
const put = (date, availableQuantity = 4) => stock.set(`${key}|${date}`, { stockKey: key, rentalDate: date, availableQuantity })

test('validates item count, quantity, dates, maximum range and future horizon', () => {
  assert.throws(() => availability.cleanLines([]), /1 to 20/)
  assert.throws(() => availability.cleanLines(Array(21).fill(input())), /1 to 20/)
  for (const quantity of [0, 1.5, 11, '2']) assert.throws(() => availability.cleanLines([input({ quantity })]), /quantity/)
  assert.throws(() => availability.cleanLines([input({ startDate: '2027-02-30' })]), /real date/)
  assert.throws(() => availability.cleanLines([input({ size: 8 })]), /size must be a string/)
  assert.throws(() => availability.cleanLines([input({ endDate: '2020-01-01' })]), /on or after/)
  assert.throws(() => availability.cleanLines([input({ endDate: future(32) })]), /at most 30/)
  assert.throws(() => availability.cleanLines([input({ startDate: '2000-01-01', endDate: '2000-01-01' })]), /past/)
  assert.throws(() => availability.cleanLines([input({ startDate: future(366), endDate: future(366) })]), /within 365/)
})

test('today uses Asia/Kolkata calendar date', () => {
  const instant = new Date('2026-12-18T20:00:00.000Z')
  assert.equal(availability.todayInKolkata(instant), '2026-12-19')
  const valid = availability.cleanLines([input({ startDate: '2026-12-19', endDate: '2026-12-19' })], instant)
  assert.equal(valid.length, 1)
})

test('a missing inventory date is unavailable', async () => {
  put(future())
  const result = await availability.checkAvailability([input()])
  assert.equal(result.available, false)
  assert.match(result.items[0].reason, /No stock set for/)
})

test('aggregates duplicate lines and returns each line maxAvailable after other lines', async () => {
  put(future(), 5); put(future(1), 5); put(future(2), 5)
  const lines = [input({ quantity: 3 }), input({ quantity: 2 })]
  const result = await availability.checkAvailability(lines)
  assert.equal(result.available, true)
  assert.deepEqual(result.items.map((i) => i.maxAvailable), [3, 2])
  const insufficient = await availability.checkAvailability([input({ quantity: 4 }), input({ quantity: 2 })])
  assert.equal(insufficient.available, false)
  assert.match(insufficient.items[0].reason, /Only 3 left/)
})

test('checks maxAvailable across every date', async () => {
  put(future(), 5); put(future(1), 2); put(future(2), 4)
  const result = await availability.checkAvailability([input({ quantity: 3 })])
  assert.equal(result.items[0].maxAvailable, 2)
  assert.equal(result.items[0].available, false)
})

test('inactive product, unapproved shop and unsupported size are unavailable', async () => {
  products[0].status = 'INACTIVE'
  assert.equal((await availability.checkAvailability([input()])).items[0].reason, 'Product not available')
  products[0].status = 'ACTIVE'; shops[0].approvalStatus = 'PENDING'
  assert.equal((await availability.checkAvailability([input()])).items[0].reason, 'Product not available')
  shops[0].approvalStatus = 'APPROVED'
  assert.equal((await availability.checkAvailability([input({ size: '12' })])).items[0].reason, 'Size not offered')
})

test('availability never calls any model write function', async () => {
  put(future()); put(future(1)); put(future(2))
  for (const model of [productModel, shopModel, inventoryModel]) for (const [name, fn] of Object.entries(model)) if (/^(create|update|put|delete|remove|set|mark)/i.test(name) && typeof fn === 'function') model[name] = async () => { writes++; throw new Error('write called') }
  await availability.checkAvailability([input()])
  assert.equal(writes, 0)
})
