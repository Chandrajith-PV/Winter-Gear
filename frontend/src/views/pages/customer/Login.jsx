import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '@/controllers/AuthContext'
import { friendlyAuthError } from '@/services/auth.service'

export default function Login() {
  const { login, isMock } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await login({ email: form.email.trim().toLowerCase(), password: form.password })
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally { setBusy(false) }
  }

  return (
    <div className="container narrow section">
      <form className="panel auth-form" onSubmit={submit}>
        <h1>Welcome back</h1>
        {isMock && <p className="note warn">Demo mode: accounts are stored in this browser only. Connect Cognito to go live.</p>}
        <label>Email<input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
        <label>Password<input type="password" required autoComplete="current-password" value={form.password} onChange={set('password')} /></label>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
        <p className="muted center">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </div>
  )
}
