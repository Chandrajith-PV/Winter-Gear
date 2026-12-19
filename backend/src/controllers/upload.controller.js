const { wrap } = require('../middleware/wrap')
const { requireRole } = require('../middleware/auth')
const { ok } = require('../utils/response')
const { parseBody } = require('../utils/request')
const service = require('../services/upload.service')

// POST /uploads/presign: any logged-in user (people upload shop images while registering, before they are owners)
exports.presign = wrap(async (event) => ok(await service.presignUpload(requireRole(event), parseBody(event))))
