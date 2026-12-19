const { badRequest } = require('./errors')

/** Parses a JSON request body (API Gateway HTTP API sends it as a string). */
exports.parseBody = (event) => {
  if (!event.body) return {}
  try {
    return JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body)
  } catch {
    throw badRequest('Request body must be valid JSON')
  }
}
