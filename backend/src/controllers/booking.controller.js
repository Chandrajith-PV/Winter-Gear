const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok } = require('../utils/response')
const service = require('../services/booking.service')

exports.mine = wrap(async (event) => ok({ bookings: await service.myBookings(requireRole(event)) }))
