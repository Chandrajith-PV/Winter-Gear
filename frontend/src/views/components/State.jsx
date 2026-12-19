export function Loader({ label = 'Loading…' }) {
  return <div className="state"><div className="spinner" /><p>{label}</p></div>
}
export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state error-state">
      <p>⚠️ {message || 'Something went wrong.'}</p>
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>Try again</button>}
    </div>
  )
}
export function Empty({ title, children }) {
  return <div className="state"><h3>{title}</h3>{children}</div>
}
