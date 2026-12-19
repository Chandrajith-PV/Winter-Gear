// Table names come from environment variables set in template.yaml (Globals).
module.exports = {
  USERS: process.env.TABLE_USERS,
  SHOP: process.env.TABLE_SHOP,
  PRODUCTS: process.env.TABLE_PRODUCTS,
  INVENTORY: process.env.TABLE_INVENTORY,
  ORDERS: process.env.TABLE_ORDERS,
  SHOP_BOOKINGS: process.env.TABLE_SHOP_BOOKINGS,
  PAYMENTS: process.env.TABLE_PAYMENTS,
  REVIEWS: process.env.TABLE_REVIEWS,
}
