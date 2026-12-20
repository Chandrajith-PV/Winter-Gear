const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok, created } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/payment.service')

exports.create = wrap(async (event) => created(await service.createPayment(requireRole(event), parseBody(event).orderId)))
exports.verify = wrap(async (event) => ok(await service.verifyPayment(requireRole(event), parseBody(event))))
exports.invoice = wrap(async (event) => ok(await service.getInvoice(requireRole(event), event.pathParameters?.orderId)))

