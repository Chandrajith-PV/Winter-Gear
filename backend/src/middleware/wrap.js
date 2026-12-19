const { json } = require('../utils/response')

/**
 * Wraps a controller function so every Lambda gets the same error handling:
 *   exports.list = wrap(async (event) => ok({...}))
 * HttpError -> its status code; anything else -> 500 (logged to CloudWatch).
 */
exports.wrap = (fn) => async (event, context) => {
  try {
    return await fn(event, context)
  } catch (err) {
    if (err.statusCode) return json(err.statusCode, { message: err.message })
    console.error('Unhandled error', err)
    return json(500, { message: 'Internal server error' })
  }
}
