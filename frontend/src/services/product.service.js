import { api } from '@/services/http'
import { mockDb } from '@/services/mock/mockDb'
import { useMockApi } from '@/config'
import { shopService } from '@/services/shop.service'

const rawList = (params = {}) => (useMockApi ? mockDb.listProducts(params) : api('/products', { query: params }))
const rawGet = (id) => (useMockApi ? mockDb.getProduct(id) : api(`/products/${id}`))

// Products only store shopId; attach shopName/location so views can show them.
let shopMap
const getShopMap = () => {
  shopMap ??= shopService.list().then((r) => Object.fromEntries(r.items.map((s) => [s.shopId, s])))
  shopMap.catch(() => { shopMap = undefined })
  return shopMap
}
const withShop = (p, map) => ({ ...p, shopName: map[p.shopId]?.shopName, shopLocation: map[p.shopId]?.location })

export const productService = {
  async list(params = {}) {
    const [res, map] = await Promise.all([rawList(params), getShopMap()])
    return { items: res.items.map((p) => withShop(p, map)) }
  },
  async get(id) {
    const [p, map] = await Promise.all([rawGet(id), getShopMap()])
    return withShop(p, map)
  },
}
