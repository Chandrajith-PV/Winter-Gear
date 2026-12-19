import { api } from '@/services/http'
import { mockShopProducts } from '@/services/mock/mockShopProducts'
import { useMockApi } from '@/config'

const id = (productId) => encodeURIComponent(productId)

/** Shop owner's products and stock. The server takes the shop from the login, so no shopId is ever sent. */
export const shopProductsService = {
  /** Every product of my shop, including inactive ones. */
  async listMine() {
    if (useMockApi) return mockShopProducts.listMine()
    return (await api('/shops/mine/products', { auth: true })).items
  },
  create: (input) => (useMockApi ? mockShopProducts.create(input) : api('/products', { method: 'POST', body: input, auth: true })),
  update: (productId, input) =>
    useMockApi ? mockShopProducts.update(productId, input) : api(`/products/${id(productId)}`, { method: 'PUT', body: input, auth: true }),
  /** Soft delete: the product becomes INACTIVE. */
  deactivate: (productId) =>
    useMockApi ? mockShopProducts.deactivate(productId) : api(`/products/${id(productId)}`, { method: 'DELETE', auth: true }),

  /** { productId, size, from, to } -> { stockKey, items: [date records] } */
  getStock: (query) => (useMockApi ? mockShopProducts.getStock(query) : api('/stock', { query, auth: true })),
  /** { productId, size, from, to, quantity } sets the total for every date in the range. */
  setStock: (input) => (useMockApi ? mockShopProducts.setStock(input) : api('/stock', { method: 'PUT', body: input, auth: true })),
  /** { productId, size, from, to, quantity } takes that many units out of stock for the range. */
  markDamaged: (input) =>
    useMockApi ? mockShopProducts.markDamaged(input) : api('/stock/damaged', { method: 'POST', body: input, auth: true }),
}
