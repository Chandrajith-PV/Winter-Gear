import { config } from '@/config'
import { getIdToken } from '@/services/auth.service'

/**
 * The ONLY place that calls fetch. Every service uses this so the auth header
 * and error handling stay consistent.
 *   api('/shops', { query: { q: 'boots' } })
 *   api('/shops', { method: 'POST', body: {...}, auth: true })
 */
export async function api(path, { method = 'GET', body, auth = false, query } = {}) {
  const qs = query
    ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null)).toString()
    : ''
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = await getIdToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  const res = await fetch(`${config.apiUrl}${path}${qs}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}
