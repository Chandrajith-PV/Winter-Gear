import { api } from '@/services/http'
import { mockDb } from '@/services/mock/mockDb'
import { useMockApi } from '@/config'

export const shopService = {
  list: (params = {}) => (useMockApi ? mockDb.listShops(params) : api('/shops', { query: params })),
  get: (id) => (useMockApi ? mockDb.getShop(id) : api(`/shops/${id}`)),
}
