export default function AvailabilityBadge({ result, loading = false, error = null }) {
  if (loading) return <p className="availability-badge note">Checking...</p>
  if (error) return <p className="availability-badge error-text">Availability could not be checked: {error.message}</p>
  if (!result) return null
  if (!result.available) {
    const only = result.reason?.match(/^Only (\d+) left/)
    return <p className="availability-badge error-text">{only ? `Only ${only[1]} left — not available for these dates` : `Not available for these dates${result.reason ? ` — ${result.reason}` : ''}`}</p>
  }
  return <p className="availability-badge note">{result.maxAvailable <= result.quantity ? `Only ${result.maxAvailable} left` : `Available (${result.maxAvailable} left)`}</p>
}
