const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok, created } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/ownerProduct.service')

// All routes: shop owners only. The shop always comes from the caller's own login, never from the request.
// GET /shops/mine/products: every product of my shop, including inactive ones
exports.listMine = wrap(async (event) => ok({ items: await service.listMine(requireRole(event, 'SHOP_OWNER')) }))
// POST /products
exports.create = wrap(async (event) => created(await service.createProduct(requireRole(event, 'SHOP_OWNER'), parseBody(event))))
// PUT /products/{productId}
exports.update = wrap(async (event) => ok(await service.updateProduct(requireRole(event, 'SHOP_OWNER'), event.pathParameters.productId, parseBody(event))))
// DELETE /products/{productId}: soft delete (status INACTIVE)
exports.remove = wrap(async (event) => ok(await service.deactivateProduct(requireRole(event, 'SHOP_OWNER'), event.pathParameters.productId)))
