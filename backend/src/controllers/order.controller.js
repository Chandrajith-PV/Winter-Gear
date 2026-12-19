const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok, created } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/order.service')

exports.create = wrap(async (event) => created(await service.createOrder(requireRole(event), parseBody(event).items)))
exports.get = wrap(async (event) => ok(await service.getOrder(requireRole(event), event.pathParameters?.orderId)))
exports.cancel = wrap(async (event) => ok(await service.cancelOrder(requireRole(event), event.pathParameters?.orderId)))
