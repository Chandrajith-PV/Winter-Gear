// In-browser stand-in for the AWS backend, driven by shared/seed-data.json.
// Used automatically until VITE_API_URL is set. Mirrors the real API's filtering rules.
import seed from '../../../../shared/seed-data.json'

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))
const norm = (s) => String(s || '').toLowerCase().trim()
const statusOverrides = () => { try { return JSON.parse(localStorage.getItem('wg_mock_shop_status')) || {} } catch { return {} } }
const approvedShops = () => seed.shops.filter((s) => (statusOverrides()[s.shopId] || s.approvalStatus) === 'APPROVED')
const activeProducts = () => seed.products.filter((p) => p.status === 'ACTIVE')

export const mockDb = {
  async listShops({ q, location } = {}) {
    await delay()
    return {
      items: approvedShops().filter(
        (s) =>
          (!location || norm(s.location) === norm(location)) &&
          (!q || [s.shopName, s.location, s.address].some((f) => norm(f).includes(norm(q))))
      ),
    }
  },
  async getShop(id) {
    await delay(150)
    const shop = approvedShops().find((s) => s.shopId === id)
    if (!shop) throw new Error('Shop not found')
    return shop
  },
  async listProducts({ q, category, shopId } = {}) {
    await delay()
    const shopName = (id) => seed.shops.find((s) => s.shopId === id)?.shopName || ''
    const approved = new Set(approvedShops().map((s) => s.shopId))
    return {
      items: activeProducts().filter(
        (p) =>
          approved.has(p.shopId) &&
          (!category || p.category === category) &&
          (!shopId || p.shopId === shopId) &&
          (!q || [p.name, p.description, p.category, shopName(p.shopId)].some((f) => norm(f).includes(norm(q))))
      ),
    }
  },
  async getProduct(id) {
    await delay(150)
    const p = activeProducts().find((x) => x.productId === id)
    if (!p) throw new Error('Product not found')
    return p
  },
}
