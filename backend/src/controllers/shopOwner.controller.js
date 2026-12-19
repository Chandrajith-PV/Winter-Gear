const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok, created } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/shopOwner.service')

// POST /shops: any logged-in user can open a shop (they become SHOP_OWNER)
exports.register = wrap(async (event) => created(await service.registerShop(requireRole(event), parseBody(event))))

// GET /shops/mine and PUT /shops/mine: only shop owners
exports.mine = wrap(async (event) => ok(await service.getMyShop(requireRole(event, 'SHOP_OWNER'))))
exports.update = wrap(async (event) => ok(await service.updateMyShop(requireRole(event, 'SHOP_OWNER'), parseBody(event))))
