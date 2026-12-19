const productModel = require('../models/product.model')
const shopModel = require('../models/shop.model')
const { notFound } = require('../utils/errors')

const includes = (field, q) => String(field || '').toLowerCase().includes(q.toLowerCase().trim())

exports.listProducts = async ({ q, category, shopId } = {}) => {
  // Use an index when we can, otherwise scan
  const [products, shops] = await Promise.all([
    shopId ? productModel.findByShop(shopId) : category ? productModel.findByCategory(category) : productModel.findAll(),
    shopModel.findApproved(),
  ])
  const shopNames = Object.fromEntries(shops.map((s) => [s.shopId, s.shopName]))
  return products.filter(
    (p) =>
      p.status === 'ACTIVE' &&
      shopNames[p.shopId] && // hides products of pending/rejected shops
      (!category || p.category === category) &&
      (!shopId || p.shopId === shopId) &&
      (!q || [p.name, p.description, p.category, shopNames[p.shopId]].some((f) => includes(f, q)))
  )
}

exports.getProduct = async (productId) => {
  const product = await productModel.findById(productId)
  if (!product || product.status !== 'ACTIVE') throw notFound('Product not found')
  return product
}
