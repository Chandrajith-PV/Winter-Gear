const { forbidden } = require('../utils/errors')

/** Reads the verified Cognito claims that API Gateway's JWT authorizer attached to the request. */
function getUser(event) {
  const claims = event.requestContext?.authorizer?.jwt?.claims
  if (!claims) throw forbidden('Authentication required')
  const groups = String(claims['cognito:groups'] || '').replace(/[[\]]/g, '').split(/[\s,]+/).filter(Boolean)
  const role = groups.includes('ADMIN') ? 'ADMIN' : groups.includes('SHOP_OWNER') ? 'SHOP_OWNER' : 'CUSTOMER'
  return { userId: claims.sub, username: claims['cognito:username'] || claims.sub, email: claims.email, name: claims.name, role }
}

/** Use inside a controller: const user = requireRole(event, 'SHOP_OWNER', 'ADMIN') */
function requireRole(event, ...allowed) {
  const user = getUser(event)
  if (allowed.length && !allowed.includes(user.role)) throw forbidden('You do not have access to this resource')
  return user
}

module.exports = { getUser, requireRole }
