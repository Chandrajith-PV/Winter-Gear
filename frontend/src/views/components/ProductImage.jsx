const PALETTE = {
  Boots: ['#cfe6f5', '#7fb6dc', '👢'],
  Gloves: ['#f6e3c4', '#e8a33d', '🧤'],
  Jackets: ['#d9e0f5', '#6f86d6', '🧥'],
  Goggles: ['#d7f0ee', '#4fb3aa', '🥽'],
  Thermals: ['#f3d9e0', '#d9748f', '🧣'],
}

/** Shows the S3 image if there is one, otherwise a tidy category placeholder. */
export default function ProductImage({ product, className = '' }) {
  const src = product.images?.[0]
  if (src) return <img className={`pimg ${className}`} src={src} alt={product.name} loading="lazy" />
  const [a, b, icon] = PALETTE[product.category] || ['#e3edf5', '#9ab', '❄️']
  return (
    <div className={`pimg placeholder ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b}55)` }} role="img" aria-label={product.name}>
      <span>{icon}</span>
    </div>
  )
}
