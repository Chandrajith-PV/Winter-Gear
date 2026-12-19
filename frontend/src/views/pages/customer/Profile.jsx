import { useAuth } from '@/controllers/AuthContext'

export default function Profile() {
  const { user } = useAuth()
  return (
    <div className="container narrow section">
      <h1>My profile</h1>
      <div className="panel">
        <dl className="breakdown plain">
          <div><dt>Name</dt><dd>{user.name || '-'}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Phone</dt><dd>{user.phone || '-'}</dd></div>
          <div><dt>Account type</dt><dd><span className="chip chip-sm">{user.role}</span></dd></div>
        </dl>
        <p className="note">Editing profile details can be added once the Users API is wired up.</p>
      </div>
    </div>
  )
}
