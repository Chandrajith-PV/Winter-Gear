import { useAsync } from '@/controllers/useAsync'
import { shopProductsService } from '@/services/shopProducts.service'
import { productToPayload, PRODUCT_STATUS } from '@/models/product'

/** All products of the owner's shop (including inactive). */
export const useMyProducts = (enabled = true) =>
  useAsync(() => (enabled ? shopProductsService.listMine() : Promise.resolve([])), [enabled])

/** Stock records for one product size and date range. Pass enabled=false until the choice is valid. */
export const useStock = ({ productId, size, from, to }, enabled = true) =>
  useAsync(
    () => (enabled ? shopProductsService.getStock({ productId, size, from, to }) : Promise.resolve(null)),
    [enabled, productId, size, from, to]
  )

export const shopProductsActions = {
  create: shopProductsService.create,
  update: shopProductsService.update,
  deactivate: shopProductsService.deactivate,
  reactivate: (product) => shopProductsService.update(product.productId, productToPayload(product, PRODUCT_STATUS.ACTIVE)),
  setStock: shopProductsService.setStock,
  markDamaged: shopProductsService.markDamaged,
}
