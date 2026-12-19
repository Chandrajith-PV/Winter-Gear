import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as auth from '../../services/authService'
import { useStore } from '../../context/StoreContext'

export default function Auth() {
  const { setUser } = useStore()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', code: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const field = (key, label, type = 'text', extra = {}) => (
    <input required type={type} placeholder={label} value={form[key]}
      onChange={e => setForm({ ...form, [key]: e.target.value })} {...extra} />
  )
  const enter = async () => {
    setUser(await auth.login(form))
    navigate('/')
  }
  const submit = async e => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'register' && (await auth.register(form)).needsCode) setMode('confirm')
      else {
        if (mode === 'confirm') await auth.confirm(form.email, form.code)
        await enter()
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>{{ login: 'Login', register: 'Create account', confirm: 'Check your email' }[mode]}</h1>
      {auth.isDemo && <p>Demo mode: any email and password works. Do not use a real password.</p>}
      {mode === 'register' && field('name', 'Full name')}
      {mode === 'confirm'
        ? field('code', 'Verification code')
        : <>{field('email', 'Email', 'email')}{field('password', 'Password', 'password', { minLength: 8 })}</>}
      {error && <p className="error">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : 'Continue'}</button>
      {mode !== 'confirm' && (
        <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New here? Register' : 'Have an account? Login'}
        </button>
      )}
    </form>
  )
}
