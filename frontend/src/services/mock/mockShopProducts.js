// Browser-only stand-in for the owner product and stock endpoints, used until VITE_API_URL is set.
// Applies the same rules as the backend. Data lives in localStorage.
import { mockShopOwner } from '@/services/mock/mockShopOwner'
import { validateProduct, firstError, newProductId, PRODUCT_STATUS } from '@/models/product'
import { dateRange, quantityProblem, buildStock, removeStock, stockKeyFor } from '@/models/stock'

const PRODUCTS_KEY = 'wg_mock_products' // [product]
const STOCK_KEY = 'wg_mock_inventory' // { [stockKey]: { [rentalDate]: record } }
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v))

const myShop = async () => {
  const shop = await mockShopOwner.getMine() // also checks that someone is logged in
  if (!shop) throw new Error('You have not registered a shop yet')
  return shop
}

const cleanPayload = (input) => {
  const p = {
    ...input,
    name: String(input.name ?? '').trim(),
    description: String(input.description ?? '').trim(),
    sizes: Array.isArray(input.sizes) ? input.sizes.map((s) => String(s).trim()) : [],
    images: input.images ?? [],
  }
  const problem = firstError(validateProduct(p))
  if (problem) throw new Error(problem)
  const { name, category, description, sizes, rentalPricePerDay, securityDeposit, images } = p
  return { name, category, description, images, sizes, rentalPricePerDay, securityDeposit }
}

async function myProduct(productId) {
  const shop = await myShop()
  const product = read(PRODUCTS_KEY, []).find((p) => p.productId === productId && p.shopId === shop.shopId)
  if (!product) throw new Error('Product not found')
  return { shop, product }
}

async function resolveLine({ productId, size }) {
  const { shop, product } = await myProduct(productId)
  if (!product.sizes.includes(size)) throw new Error('Choose one of the sizes this product offers')
  return { product, stockKey: stockKeyFor(shop.shopId, product.productId, size) }
}

const recordsOf = (stockKey, dates) => {
  const all = read(STOCK_KEY, {})[stockKey] || {}
  return new Map(dates.filter((d) => all[d]).map((d) => [d, all[d]]))
}
const save = (stockKey, records) => {
  const all = read(STOCK_KEY, {})
  all[stockKey] = { ...(all[stockKey] || {}), ...Object.fromEntries(records.map((r) => [r.rentalDate, r])) }
  write(STOCK_KEY, all)
}
const rangeOf = (input) => dateRange(input.from, input.to)
const summary = (stockKey, product, size, dates) => ({ stockKey, productId: product.productId, size, from: dates[0], to: dates[dates.length - 1], days: dates.length })

export const mockShopProducts = {
  async listMine() {
    await delay(150)
    const shop = await myShop()
    return read(PRODUCTS_KEY, []).filter((p) => p.shopId === shop.shopId).sort((a, b) => a.name.localeCompare(b.name))
  },
  async create(input) {
    await delay()
    const clean = cleanPayload(input)
    const shop = await myShop()
    const product = { productId: newProductId(), shopId: shop.shopId, ...clean, status: PRODUCT_STATUS.ACTIVE }
    write(PRODUCTS_KEY, [...read(PRODUCTS_KEY, []), product])
    return product
  },
  async update(productId, input) {
    await delay()
    const { product } = await myProduct(productId)
    const fields = cleanPayload(input)
    if (input.status !== undefined && !Object.values(PRODUCT_STATUS).includes(input.status)) throw new Error('Status must be ACTIVE or INACTIVE')
    const updated = { ...product, ...fields, status: input.status ?? product.status }
    write(PRODUCTS_KEY, read(PRODUCTS_KEY, []).map((p) => (p.productId === productId ? updated : p)))
    return updated
  },
  async deactivate(productId) {
    await delay()
    const { product } = await myProduct(productId)
    const updated = { ...product, status: PRODUCT_STATUS.INACTIVE }
    write(PRODUCTS_KEY, read(PRODUCTS_KEY, []).map((p) => (p.productId === productId ? updated : p)))
    return updated
  },

  async getStock(query) {
    await delay(150)
    const { product, stockKey } = await resolveLine(query)
    const dates = rangeOf(query)
    const items = dates.map((d) => recordsOf(stockKey, dates).get(d)).filter(Boolean)
    return { ...summary(stockKey, product, query.size, dates), items }
  },
  async setStock(input) {
    await delay()
    const { product, stockKey } = await resolveLine(input)
    const problem = quantityProblem(input.quantity, 0)
    if (problem) throw new Error(problem)
    const dates = rangeOf(input)
    save(stockKey, buildStock(stockKey, dates, recordsOf(stockKey, dates), input.quantity))
    return { ...summary(stockKey, product, input.size, dates), totalQuantity: input.quantity }
  },
  async markDamaged(input) {
    await delay()
    const { product, stockKey } = await resolveLine(input)
    const problem = quantityProblem(input.quantity, 1)
    if (problem) throw new Error(problem)
    const dates = rangeOf(input)
    save(stockKey, removeStock(dates, recordsOf(stockKey, dates), input.quantity))
    return { ...summary(stockKey, product, input.size, dates), removed: input.quantity }
  },
}
