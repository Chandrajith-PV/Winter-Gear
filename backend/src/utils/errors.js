class HttpError extends Error {
  constructor(statusCode, message) { super(message); this.statusCode = statusCode }
}
module.exports = {
  HttpError,
  notFound: (msg = 'Not found') => new HttpError(404, msg),
  badRequest: (msg = 'Bad request') => new HttpError(400, msg),
  forbidden: (msg = 'Forbidden') => new HttpError(403, msg),
  conflict: (msg = 'Conflict') => new HttpError(409, msg),
}
