const { wrap } = require('../middleware/wrap')
const { ok } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/availability.service')

exports.check = wrap(async (event) => ok(await service.checkAvailability(parseBody(event).items)))
