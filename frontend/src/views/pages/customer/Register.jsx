import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '@/controllers/AuthContext'
import { friendlyAuthError } from '@/services/auth.service'

export default function Register() {
  const { register, confirm, login, isMock } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState('form')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const email = form.email.trim().toLowerCase()

  const run = async (fn) => {
    setBusy(true); setError('')
    try { await fn() } catch (err) { setError(friendlyAuthError(err)) } finally { setBusy(false) }
  }

  const submit = (e) => {
    e.preventDefault()
    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    run(async () => {
      const phone = form.phone.trim()
      // Cognito needs E.164 (+919876543210). Assume India if a 10-digit number is typed.
      const e164 = phone ? (phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`) : undefined
      const res = await register({ name: form.name.trim(), email, phone: e164, password: form.password })
      if (res.needsConfirmation) setStep('confirm')
      else { await login({ email, password: form.password }); navigate('/') }
    })
  }

  const verify = (e) => {
    e.preventDefault()
    run(async () => {
      await confirm({ email, code: code.trim() })
      await login({ email, password: form.password })
      navigate('/')
    })
  }

  if (step === 'confirm') {
    return (
      <div className="container narrow section">
        <form className="panel auth-form" onSubmit={verify}>
          <h1>Check your email</h1>
          <p className="muted">We sent a 6-digit code to <strong>{email}</strong>.</p>
          <label>Verification code<input inputMode="numeric" required value={code} onChange={(e) => setCode(e.target.value)} /></label>
          {error && <p className="error-text" role="alert">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Verifying…' : 'Verify and continue'}</button>
        </form>
      </div>
    )
  }

  return (
    <div className="container narrow section">
      <form className="panel auth-form" onSubmit={submit}>
        <h1>Create your account</h1>
        {isMock && <p className="note warn">Demo mode: accounts are stored in this browser only. Connect Cognito to go live.</p>}
        <label>Full name<input required autoComplete="name" value={form.name} onChange={set('name')} /></label>
        <label>Email<input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
        <label>Phone (optional)<input type="tel" autoComplete="tel" placeholder="9876543210" value={form.phone} onChange={set('phone')} /></label>
        <label>Password<input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
          <small className="muted">8+ characters with upper and lower case letters and a number.</small>
        </label>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="muted center">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  )
}
