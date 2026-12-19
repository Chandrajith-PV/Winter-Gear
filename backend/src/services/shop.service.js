const shopModel = require('../models/shop.model')
const { notFound } = require('../utils/errors')

const includes = (field, q) => String(field || '').toLowerCase().includes(q.toLowerCase().trim())

exports.listShops = async ({ q, location } = {}) => {
  const shops = await shopModel.findApproved()
  return shops.filter(
    (s) =>
      (!location || s.location?.toLowerCase() === location.toLowerCase()) &&
      (!q || [s.shopName, s.location, s.address].some((f) => includes(f, q)))
  )
}

exports.getShop = async (shopId) => {
  const shop = await shopModel.findById(shopId)
  if (!shop || shop.approvalStatus !== 'APPROVED') throw notFound('Shop not found')
  return shop
}
