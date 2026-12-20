import { CognitoUserPool, CognitoUser, AuthenticationDetails, CognitoUserAttribute } from 'amazon-cognito-identity-js'
import { config, useMockAuth } from '@/config'

let pool
const getPool = () => {
  if (!pool) pool = new CognitoUserPool({ UserPoolId: config.userPoolId, ClientId: config.clientId })
  return pool
}

const wrap = (fn) => new Promise((resolve, reject) => fn((err, res) => (err ? reject(err) : resolve(res))))

// ---------- MOCK (dev only, passwords kept in localStorage!) ----------
const MOCK_USERS = 'wg_mock_users'
const MOCK_SESSION = 'wg_mock_session'
const read = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d }
}

// Demo-only administrator for mock mode (no AWS). Real admins are made with the Cognito ADMIN group.
export const MOCK_ADMIN = { sub: 'mock-admin', email: 'admin@wintergear.test', password: 'Admin@123', name: 'Demo Admin', role: 'ADMIN' }

const mockAuth = {
  async signUp({ email, password, name, phone }) {
    const users = read(MOCK_USERS, [])
    if (users.some((u) => u.email === email)) throw new Error('An account with this email already exists.')
    users.push({ sub: crypto.randomUUID(), email, password, name, phone, role: 'CUSTOMER' })
    localStorage.setItem(MOCK_USERS, JSON.stringify(users))
    return { needsConfirmation: false }
  },
  async confirm() {},
  async signIn({ email, password }) {
    const u = email === MOCK_ADMIN.email && password === MOCK_ADMIN.password ? MOCK_ADMIN : read(MOCK_USERS, []).find((x) => x.email === email && x.password === password)
    if (!u) throw new Error('Incorrect email or password.')
    const { password: _pw, ...safe } = u
    localStorage.setItem(MOCK_SESSION, JSON.stringify(safe))
    return safe
  },
  async current() { return read(MOCK_SESSION, null) },
  async signOut() { localStorage.removeItem(MOCK_SESSION) },
  async token() { return null },
}

// ---------- REAL (Amazon Cognito) ----------
const userFromSession = (session) => {
  const p = session.getIdToken().decodePayload()
  const groups = p['cognito:groups'] || []
  const role = groups.includes('ADMIN') ? 'ADMIN' : groups.includes('SHOP_OWNER') ? 'SHOP_OWNER' : 'CUSTOMER'
  return { sub: p.sub, email: p.email, name: p.name, phone: p.phone_number, role }
}

const realAuth = {
  async signUp({ email, password, name, phone }) {
    const attrs = [
      new CognitoUserAttribute({ Name: 'email', Value: email }),
      new CognitoUserAttribute({ Name: 'name', Value: name }),
    ]
    if (phone) attrs.push(new CognitoUserAttribute({ Name: 'phone_number', Value: phone }))
    await wrap((cb) => getPool().signUp(email, password, attrs, null, cb))
    return { needsConfirmation: true }
  },
  async confirm({ email, code }) {
    const user = new CognitoUser({ Username: email, Pool: getPool() })
    await wrap((cb) => user.confirmRegistration(code, true, cb))
  },
  async signIn({ email, password }) {
    const user = new CognitoUser({ Username: email, Pool: getPool() })
    const session = await new Promise((resolve, reject) =>
      user.authenticateUser(new AuthenticationDetails({ Username: email, Password: password }), {
        onSuccess: resolve,
        onFailure: reject,
      })
    )
    return userFromSession(session)
  },
  async current() {
    const user = getPool().getCurrentUser()
    if (!user) return null
    const session = await wrap((cb) => user.getSession(cb)).catch(() => null)
    return session?.isValid() ? userFromSession(session) : null
  },
  async signOut() { getPool().getCurrentUser()?.signOut() },
  async token() {
    const user = getPool().getCurrentUser()
    if (!user) return null
    const session = await wrap((cb) => user.getSession(cb)).catch(() => null)
    return session?.getIdToken().getJwtToken() ?? null
  },
}

// Mock mode only: stands in for the backend adding the user to the SHOP_OWNER group.
// The role takes effect at the next login, exactly like the real Cognito token.
export function promoteMockUser(sub) {
  const users = read(MOCK_USERS, []).map((u) => (u.sub === sub ? { ...u, role: 'SHOP_OWNER' } : u))
  localStorage.setItem(MOCK_USERS, JSON.stringify(users))
}

export const auth = useMockAuth ? mockAuth : realAuth
export const getIdToken = () => auth.token()

export const friendlyAuthError = (err) => {
  const map = {
    UsernameExistsException: 'An account with this email already exists.',
    NotAuthorizedException: 'Incorrect email or password.',
    UserNotConfirmedException: 'Please confirm your email first.',
    CodeMismatchException: 'That code is incorrect.',
    ExpiredCodeException: 'That code has expired. Please register again.',
    InvalidPasswordException: 'Password must be 8+ characters with upper, lower case and a number.',
  }
  return map[err?.code] || map[err?.name] || err?.message || 'Something went wrong.'
}
