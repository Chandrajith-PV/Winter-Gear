const { wrap } = require('../middleware/wrap')
const { ok } = require('../utils/response')
const { getUser } = require('../middleware/auth')

// Example of a protected endpoint: returns who the API thinks you are.
exports.get = wrap(async (event) => ok(getUser(event)))
