const crypto = require('crypto')
const shopModel = require('../models/shop.model')
const productModel = require('../models/ownerProduct.model')
const s3Model = require('../models/s3.model')
const { badRequest, notFound } = require('../utils/errors')

const CATEGORIES = ['Boots', 'Gloves', 'Jackets', 'Goggles', 'Thermals']
const STATUSES = ['ACTIVE', 'INACTIVE']
const MAX_IMAGES = 4
const MAX_SIZES = 10
const MAX_SIZE_LENGTH = 20

/** Validates and cleans product input. Throws 400 with a readable message. `status` is optional. */
function cleanProductInput(input = {}) {
  const name = String(input.name ?? '').trim()
  const category = String(input.category ?? '').trim()
  const description = String(input.description ?? '').trim()
  const images = input.images ?? []
  const sizes = input.sizes
  const { rentalPricePerDay, securityDeposit } = input

  if (name.length < 2 || name.length > 80) throw badRequest('Product name must be 2 to 80 characters')
  if (!CATEGORIES.includes(category)) throw badRequest(`Category must be one of: ${CATEGORIES.join(', ')}`)
  if (description.length > 500) throw badRequest('Description must be at most 500 characters')

  if (!Array.isArray(sizes) || sizes.length < 1 || sizes.length > MAX_SIZES) throw badRequest(`Add 1 to ${MAX_SIZES} sizes`)
  const cleanSizes = sizes.map((s) => (typeof s === 'string' ? s.trim() : ''))
  if (cleanSizes.some((s) => !s || s.length > MAX_SIZE_LENGTH)) throw badRequest(`Each size must be 1 to ${MAX_SIZE_LENGTH} characters`)
  if (new Set(cleanSizes).size !== cleanSizes.length) throw badRequest('Sizes must be different from each other')

  if (typeof rentalPricePerDay !== 'number' || !Number.isFinite(rentalPricePerDay) || rentalPricePerDay <= 0) throw badRequest('Rental price per day must be a number greater than 0')
  if (typeof securityDeposit !== 'number' || !Number.isFinite(securityDeposit) || securityDeposit < 0) throw badRequest('Security deposit must be a number, 0 or more')

  if (!Array.isArray(images) || images.length > MAX_IMAGES) throw badRequest(`You can add up to ${MAX_IMAGES} images`)
  // Only accept images that were uploaded to our own bucket
  const prefix = s3Model.publicUrlPrefix()
  for (const url of images) {
    if (typeof url !== 'string' || !url.startsWith(prefix || 'https://')) throw badRequest('Invalid image URL')
  }

  const clean = { name, category, description, images, sizes: cleanSizes, rentalPricePerDay, securityDeposit }
  if (input.status !== undefined) {
    if (!STATUSES.includes(input.status)) throw badRequest('Status must be ACTIVE or INACTIVE')
    clean.status = input.status
  }
  return clean
}

/** The caller's own shop. shopId is never read from the request. */
async function myShop(user) {
  const shop = await shopModel.findByOwner(user.userId)
  if (!shop) throw notFound('You have not registered a shop yet')
  return shop
}

/** A product that belongs to the caller's shop. Someone else's product looks exactly like a missing one. */
async function myProduct(user, productId) {
  const shop = await myShop(user)
  const product = typeof productId === 'string' ? await productModel.findById(productId) : null
  if (!product || product.shopId !== shop.shopId) throw notFound('Product not found')
  return { shop, product }
}

exports.listMine = async (user) => {
  const shop = await myShop(user)
  const items = await productModel.findByShop(shop.shopId)
  return items.sort((a, b) => String(a.name).localeCompare(String(b.name)) || a.productId.localeCompare(b.productId))
}

exports.createProduct = async (user, input) => {
  const clean = cleanProductInput(input)
  const shop = await myShop(user) // pending shops may add products too
  const product = {
    productId: `P${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    shopId: shop.shopId,
    ...clean,
    status: clean.status || 'ACTIVE',
  }
  await productModel.create(product)
  return product
}

exports.updateProduct = async (user, productId, input) => {
  const { product } = await myProduct(user, productId)
  const fields = cleanProductInput(input)
  if (!fields.status) fields.status = product.status // an edit without a status keeps the current one
  return productModel.update(product.productId, fields)
}

/** "Delete" is a soft delete: the product stays in the table as INACTIVE. */
exports.deactivateProduct = async (user, productId) => {
  const { product } = await myProduct(user, productId)
  return productModel.update(product.productId, { status: 'INACTIVE' })
}

exports.myShop = myShop
exports.myProduct = myProduct
exports.CATEGORIES = CATEGORIES
exports.MAX_IMAGES = MAX_IMAGES
exports.MAX_SIZES = MAX_SIZES
