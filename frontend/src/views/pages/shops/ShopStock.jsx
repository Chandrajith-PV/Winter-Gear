import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useMyShop } from '@/controllers/shopOwner.controller'
import { useMyProducts, useStock, shopProductsActions } from '@/controllers/shopProducts.controller'
import { addDays, dateRange, parseQuantity, quantityProblem, rangeProblem, toISODate, MAX_STOCK_DAYS } from '@/models/stock'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function ShopStock() {
  const shop = useMyShop()
  const products = useMyProducts(!!shop.data)
  if (shop.loading || (shop.data && products.loading)) return <div className="container section"><Loader /></div>
  if (shop.error) return <div className="container section"><ErrorBox message={shop.error.message} onRetry={shop.reload} /></div>
  if (!shop.data) return <Navigate to="/shop/register" replace />
  if (products.error) return <div className="container section"><ErrorBox message={products.error.message} onRetry={products.reload} /></div>
  if (!products.data.length) {
    return (
      <div className="container section">
        <h1>Stock</h1>
        <Empty title="Add a product first">
          <p className="muted">Stock is set for each product and size.</p>
          <Link to="/shop/products/new" className="btn btn-primary">Add a product</Link>
        </Empty>
      </div>
    )
  }
  return <StockManager products={products.data} />
}

function StockManager({ products }) {
  const today = toISODate(new Date())
  const [productId, setProductId] = useState(products[0].productId)
  const [size, setSize] = useState('')
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(addDays(today, 13))

  const product = products.find((p) => p.productId === productId) || products[0]
  const chosenSize = product.sizes.includes(size) ? size : product.sizes[0]
  const problem = rangeProblem(from, to)
  const stock = useStock({ productId: product.productId, size: chosenSize, from, to }, !problem)

  return (
    <div className="container section">
      <h1>Stock</h1>
      <p className="muted">Choose a product, size and dates. Then set how many you own, or take damaged items out of stock.</p>

      <section className="panel">
        <div className="form-grid">
          <label>Product
            <select value={product.productId} onChange={(e) => setProductId(e.target.value)}>
              {products.map((p) => <option key={p.productId} value={p.productId}>{p.name}{p.status === 'INACTIVE' ? ' (inactive)' : ''}</option>)}
            </select>
          </label>
          <label>Size
            <select value={chosenSize} onChange={(e) => setSize(e.target.value)}>
              {product.sizes.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        {problem && <p className="error-text" role="alert">{problem}</p>}
        <p className="note">Up to {MAX_STOCK_DAYS} days at a time.</p>
      </section>

      <div className="stock-actions">
        <QuantityAction
          title="Set stock"
          help="Sets the total number you own on every date in the range. Items already reserved or rented stay as they are."
          button="Save stock"
          min={0}
          disabled={!!problem}
          run={(quantity) => shopProductsActions.setStock({ productId: product.productId, size: chosenSize, from, to, quantity })}
          done={(r) => `Saved ${r.totalQuantity} in stock for ${r.days} day(s).`}
          onDone={stock.reload}
        />
        <QuantityAction
          title="Mark damaged or unavailable"
          help="Takes this many items out of stock on every date in the range. You cannot remove items that are already reserved or rented."
          button="Remove from stock"
          min={1}
          disabled={!!problem}
          run={(quantity) => shopProductsActions.markDamaged({ productId: product.productId, size: chosenSize, from, to, quantity })}
          done={(r) => `Removed ${r.removed} from stock for ${r.days} day(s).`}
          onDone={stock.reload}
        />
      </div>

      <StockTable problem={problem} from={from} to={to} stock={stock} />
    </div>
  )
}

function QuantityAction({ title, help, button, min, disabled, run, done, onDone }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setMessage(''); setError('')
    const quantity = parseQuantity(text)
    const bad = quantityProblem(quantity, min)
    if (bad) return setError(bad)
    setBusy(true)
    try {
      setMessage(done(await run(quantity)))
      onDone()
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>{title}</h2>
      <p className="note">{help}</p>
      <label>Quantity
        <input type="number" min={min} step="1" inputMode="numeric" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {error && <p className="error-text" role="alert">{error}</p>}
      {message && <p className="success-text" role="status">{message}</p>}
      <button className="btn btn-primary" disabled={busy || disabled}>{busy ? 'Saving…' : button}</button>
    </form>
  )
}

function StockTable({ problem, from, to, stock }) {
  if (problem) return null
  if (stock.loading) return <div className="panel"><Loader label="Loading stock…" /></div>
  if (stock.error) return <div className="panel"><ErrorBox message={stock.error.message} onRetry={stock.reload} /></div>

  const byDate = new Map(stock.data.items.map((r) => [r.rentalDate, r]))
  const dates = dateRange(from, to)
  const setCount = dates.filter((d) => byDate.has(d)).length

  return (
    <section className="panel">
      <h2>Current stock</h2>
      <p className="note">{setCount} of {dates.length} date(s) have stock set.</p>
      <div className="stock-scroll">
        <table className="stock-table">
          <thead>
            <tr><th>Date</th><th>Total</th><th>Reserved</th><th>Rented</th><th>Available</th></tr>
          </thead>
          <tbody>
            {dates.map((d) => {
              const r = byDate.get(d)
              return r ? (
                <tr key={d}><td>{d}</td><td>{r.totalQuantity}</td><td>{r.reservedQuantity}</td><td>{r.rentedQuantity}</td><td><strong>{r.availableQuantity}</strong></td></tr>
              ) : (
                <tr key={d} className="stock-unset"><td>{d}</td><td colSpan={4}>Not set</td></tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
