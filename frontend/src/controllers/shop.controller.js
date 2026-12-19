import { useAsync } from '@/controllers/useAsync'
import { shopService } from '@/services/shop.service'

/** Controllers connect views to services: they own loading/error state, views just render. */
export const useShops = (params = {}) => useAsync(() => shopService.list(params), [params.q, params.location])
export const useShop = (id) => useAsync(() => shopService.get(id), [id])
