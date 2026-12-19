import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { CATEGORIES, LOCATIONS } from '@/models/constants'
import { useProducts } from '@/controllers/product.controller'
import { useShops } from '@/controllers/shop.controller'
import ProductCard from '@/views/components/ProductCard'
import ShopCard from '@/views/components/ShopCard'
import { Loader, ErrorBox } from '@/views/components/State'
import SearchBar from '@/views/components/SearchBar'

const ICONS = { Boots: '👢', Gloves: '🧤', Jackets: '🧥', Goggles: '🥽', Thermals: '🧣' }

export default function Home() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const products = useProducts()
  const shops = useShops()

  const submit = (e) => {
    e.preventDefault()
    navigate(`/products?q=${encodeURIComponent(q)}`)
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <span className="badge">Kashmir winter rentals</span>
          <h1>Don't buy it for a week.<br />Rent it for the snow.</h1>
          <p>Boots, jackets, gloves and goggles from trusted local shops in Srinagar, Gulmarg, Pahalgam and Sonamarg. Compare, pick your dates and book in one cart.</p>
          <form onSubmit={submit} className="hero-search">
            <SearchBar value={q} onChange={setQ} placeholder="Search snow boots, jackets, Gulmarg…" />
            <button className="btn btn-accent" type="submit">Search</button>
          </form>
          <div className="chips">
            {LOCATIONS.map((l) => (
              <Link key={l} className="chip chip-light" to={`/shops?location=${l}`}>📍 {l}</Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <h2>Shop by category</h2>
        <div className="category-grid">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/products?category=${c}`} className="category-tile">
              <span>{ICONS[c]}</span>{c}
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="row-between">
          <h2>Rental shops</h2>
          <Link to="/shops" className="link-arrow">All shops →</Link>
        </div>
        {shops.loading ? <Loader /> : shops.error ? <ErrorBox message={shops.error.message} onRetry={shops.reload} /> : (
          <div className="grid grid-3">
            {shops.data.items.slice(0, 3).map((s) => <ShopCard key={s.shopId} shop={s} />)}
          </div>
        )}
      </section>

      <section className="container section">
        <div className="row-between">
          <h2>Popular gear</h2>
          <Link to="/products" className="link-arrow">All products →</Link>
        </div>
        {products.loading ? <Loader /> : products.error ? <ErrorBox message={products.error.message} onRetry={products.reload} /> : (
          <div className="grid grid-4">
            {products.data.items.slice(0, 4).map((p) => <ProductCard key={p.productId} product={p} />)}
          </div>
        )}
      </section>

      <section className="container section how">
        <h2>How it works</h2>
        <ol className="steps">
          <li><strong>Pick your gear</strong><span>Browse shops and compare daily prices.</span></li>
          <li><strong>Choose dates</strong><span>Select size, quantity and rental period.</span></li>
          <li><strong>Pay once</strong><span>One checkout, a separate booking for every shop.</span></li>
          <li><strong>Collect &amp; return</strong><span>Show your QR code at the shop.</span></li>
        </ol>
      </section>
    </>
  )
}
