const { wrap } = require('../middleware/wrap')
const { ok } = require('../utils/response')
const productService = require('../services/product.service')

exports.list = wrap(async (event) => ok({ items: await productService.listProducts(event.queryStringParameters || {}) }))
exports.get = wrap(async (event) => ok(await productService.getProduct(event.pathParameters.productId)))
