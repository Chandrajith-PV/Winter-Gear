const crypto = require('crypto')
const shopModel = require('../models/shop.model')
const cognitoModel = require('../models/cognito.model')
const s3Model = require('../models/s3.model')
const { badRequest, conflict, notFound } = require('../utils/errors')

const LOCATIONS = ['Srinagar', 'Gulmarg', 'Pahalgam', 'Sonamarg']
const MAX_IMAGES = 5

/** Validates and cleans shop input. Throws 400 with a readable message. */
function cleanShopInput(input = {}) {
  const shopName = String(input.shopName || '').trim()
  const address = String(input.address || '').trim()
  const contact = String(input.contact || '').trim()
  const location = String(input.location || '').trim()
  const images = input.images ?? []

  if (shopName.length < 2 || shopName.length > 80) throw badRequest('Shop name must be 2 to 80 characters')
  if (address.length < 5 || address.length > 200) throw badRequest('Address must be 5 to 200 characters')
  if (!LOCATIONS.includes(location)) throw badRequest(`Location must be one of: ${LOCATIONS.join(', ')}`)
  if (!/^\+?[0-9 ()-]{8,18}$/.test(contact)) throw badRequest('Enter a valid contact phone number')
  if (!Array.isArray(images) || images.length > MAX_IMAGES) throw badRequest(`You can add up to ${MAX_IMAGES} images`)

  // Only accept images that were uploaded to our own bucket
  const prefix = s3Model.publicUrlPrefix()
  for (const url of images) {
    if (typeof url !== 'string' || !url.startsWith(prefix || 'https://')) throw badRequest('Invalid image URL')
  }
  return { shopName, address, location, contact, images }
}

exports.registerShop = async (user, input) => {
  const clean = cleanShopInput(input)
  if (await shopModel.findByOwner(user.userId)) throw conflict('You have already registered a shop')

  // Role first: if creating the shop fails, the dashboard simply sends the user back to register.
  await cognitoModel.addUserToGroup(user.username, 'SHOP_OWNER')

  const shop = {
    shopId: `S${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    ownerId: user.userId,
    ...clean,
    approvalStatus: 'PENDING',
    rating: 0,
    createdAt: new Date().toISOString(),
  }
  await shopModel.create(shop)
  return shop
}

exports.getMyShop = async (user) => {
  const shop = await shopModel.findByOwner(user.userId)
  if (!shop) throw notFound('You have not registered a shop yet')
  return shop
}

exports.updateMyShop = async (user, input) => {
  const shop = await exports.getMyShop(user) // ownership is guaranteed: we look up by the caller's own id
  const fields = cleanShopInput(input)
  if (shop.approvalStatus === 'REJECTED') fields.approvalStatus = 'PENDING' // editing resubmits for review
  return shopModel.update(shop.shopId, fields)
}

exports.LOCATIONS = LOCATIONS
exports.MAX_IMAGES = MAX_IMAGES
