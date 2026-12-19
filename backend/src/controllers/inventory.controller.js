const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/inventory.service')

// All routes: shop owners only, and only for products of their own shop.
// PUT /stock: set the total quantity for every date in a range
exports.set = wrap(async (event) => ok(await service.setStock(requireRole(event, 'SHOP_OWNER'), parseBody(event))))
// GET /stock?productId=&size=&from=&to=
exports.get = wrap(async (event) => ok(await service.getStock(requireRole(event, 'SHOP_OWNER'), event.queryStringParameters || {})))
// POST /stock/damaged: take N units out of stock for a date range
exports.damaged = wrap(async (event) => ok(await service.markDamaged(requireRole(event, 'SHOP_OWNER'), parseBody(event))))
