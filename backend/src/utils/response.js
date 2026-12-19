// CORS headers are added by API Gateway (see template.yaml), so only JSON is needed here.
const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
module.exports = { ok: (b) => json(200, b), created: (b) => json(201, b), json }
