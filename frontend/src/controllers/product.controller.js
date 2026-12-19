import { useAsync } from '@/controllers/useAsync'
import { productService } from '@/services/product.service'

export const useProducts = (params = {}) =>
  useAsync(() => productService.list(params), [params.q, params.category, params.shopId])
export const useProduct = (id) => useAsync(() => productService.get(id), [id])
