const { wrap } = require('../middleware/wrap')
const { ok } = require('../utils/response')
const shopService = require('../services/shop.service')

exports.list = wrap(async (event) => ok({ items: await shopService.listShops(event.queryStringParameters || {}) }))
exports.get = wrap(async (event) => ok(await shopService.getShop(event.pathParameters.shopId)))
