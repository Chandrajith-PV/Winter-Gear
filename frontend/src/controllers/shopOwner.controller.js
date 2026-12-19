import { useAsync } from '@/controllers/useAsync'
import { shopOwnerService } from '@/services/shopOwner.service'

/** The owner's shop (null if none). Pass enabled=false to skip the request. */
export const useMyShop = (enabled = true) =>
  useAsync(() => (enabled ? shopOwnerService.getMine() : Promise.resolve(null)), [enabled])

export const shopOwnerActions = {
  register: shopOwnerService.register,
  update: shopOwnerService.update,
  uploadImage: shopOwnerService.uploadImage,
}
