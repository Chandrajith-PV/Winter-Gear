// Sample data until the API is ready. Field names follow the DynamoDB tables.
const shops = [
  { shopId: 'S101', shopName: 'Snow Peak Rentals', location: 'Gulmarg', address: 'Near Gondola Station', contact: '90000 00001', rating: 4.6 },
  { shopId: 'S102', shopName: 'Dal Winter Store', location: 'Srinagar', address: 'Boulevard Road', contact: '90000 00002', rating: 4.3 },
  { shopId: 'S103', shopName: 'Valley Gear Hub', location: 'Pahalgam', address: 'Main Market', contact: '90000 00003', rating: 4.4 }
]
const p = (productId, shopId, name, category, sizes, rentalPricePerDay, securityDeposit, description) =>
  ({ productId, shopId, name, category, sizes, rentalPricePerDay, securityDeposit, description, images: [] })
const products = [
  p('P101', 'S101', 'Snow Boots', 'Boots', ['6', '7', '8', '9'], 150, 500, 'Waterproof boots with good grip.'),
  p('P102', 'S101', 'Ski Jacket', 'Jackets', ['M', 'L', 'XL'], 300, 1500, 'Insulated, wind-resistant jacket.'),
  p('P103', 'S102', 'Waterproof Gloves', 'Gloves', ['S', 'M', 'L'], 60, 200, 'Warm lined gloves for snow.'),
  p('P104', 'S102', 'Snow Goggles', 'Goggles', ['Free'], 80, 300, 'UV-protected anti-fog goggles.'),
  p('P105', 'S103', 'Trek Boots', 'Boots', ['7', '8', '9', '10'], 130, 500, 'Ankle-high boots for icy trails.')
]

const BASE = import.meta.env.VITE_API_URL
async function get(path, fallback) {
  if (!BASE) return fallback
  const res = await fetch(BASE + path)
  if (!res.ok) throw new Error('Could not load data')
  return res.json()
}
export const getShops = () => get('/shops', shops)
export const getProducts = () => get('/products', products)
