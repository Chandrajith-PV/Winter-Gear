const crypto = require('crypto')
const s3Model = require('../models/s3.model')
const { badRequest } = require('../utils/errors')

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_BYTES = 5 * 1024 * 1024
const KINDS = ['shop', 'product'] // product is used by the products branch

exports.presignUpload = async (user, { kind, contentType, size } = {}) => {
  if (!KINDS.includes(kind)) throw badRequest('kind must be "shop" or "product"')
  if (!TYPES[contentType]) throw badRequest('Only JPG, PNG or WebP images are allowed')
  if (!Number.isFinite(size) || size <= 0 || size > MAX_BYTES) throw badRequest('Image must be larger than 0 and at most 5 MB')

  const key = `${kind}/${user.userId}/${crypto.randomUUID()}.${TYPES[contentType]}`
  return {
    key,
    uploadUrl: await s3Model.createUploadUrl(key, contentType),
    publicUrl: s3Model.publicUrl(key),
    headers: { 'Content-Type': contentType },
  }
}
