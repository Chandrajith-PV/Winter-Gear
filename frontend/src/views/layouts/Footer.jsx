import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <strong>WinterGear</strong>
          <p>Rent winter accessories from trusted local shops in Kashmir. Pack light, stay warm.</p>
        </div>
        <div className="footer-links">
          <Link to="/shops">Browse shops</Link>
          <Link to="/products">Browse products</Link>
          <Link to="/register">Create account</Link>
        </div>
      </div>
    </footer>
  )
}
