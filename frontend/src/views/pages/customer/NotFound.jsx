import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container narrow section empty">
      <h1>Page not found</h1>
      <p className="muted">That trail doesn't exist.</p>
      <Link className="btn btn-primary" to="/">Back to home</Link>
    </div>
  )
}
