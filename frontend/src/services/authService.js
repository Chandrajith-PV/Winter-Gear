// Uses Amazon Cognito when .env is filled, otherwise a local demo login.
import { Amplify } from 'aws-amplify'
import * as cognito from 'aws-amplify/auth'

const userPoolId = import.meta.env.VITE_USER_POOL_ID
const userPoolClientId = import.meta.env.VITE_USER_POOL_CLIENT_ID
export const isDemo = !userPoolId || !userPoolClientId
if (!isDemo) Amplify.configure({ Auth: { Cognito: { userPoolId, userPoolClientId } } })

const KEY = 'wg_demo_user'

export async function register({ name, email, password }) {
  if (isDemo) {
    localStorage.setItem(KEY, JSON.stringify({ name, email }))
    return { needsCode: false }
  }
  const res = await cognito.signUp({
    username: email, password,
    options: { userAttributes: { email, name } }
  })
  return { needsCode: !res.isSignUpComplete }
}

export const confirm = (email, code) =>
  cognito.confirmSignUp({ username: email, confirmationCode: code })

export async function login({ email, password }) {
  if (isDemo) {
    const user = { name: email.split('@')[0], email }
    localStorage.setItem(KEY, JSON.stringify(user))
    return user
  }
  const res = await cognito.signIn({ username: email, password })
  if (!res.isSignedIn) throw new Error('Sign-in not complete. Confirm your email first.')
  return currentUser()
}

export async function currentUser() {
  if (isDemo) return JSON.parse(localStorage.getItem(KEY) || 'null')
  try {
    const a = await cognito.fetchUserAttributes()
    return { name: a.name, email: a.email }
  } catch {
    return null
  }
}

export async function logout() {
  if (isDemo) localStorage.removeItem(KEY)
  else await cognito.signOut()
}
