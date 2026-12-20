const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3')
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')

const s3 = new S3Client({})
const bucket = () => process.env.UPLOADS_BUCKET
const region = () => process.env.AWS_REGION

module.exports = {
  /** Short-lived URL the browser can PUT a file to directly (the file never goes through Lambda). */
  createUploadUrl: (Key, ContentType) =>
    getSignedUrl(s3, new PutObjectCommand({ Bucket: bucket(), Key, ContentType }), { expiresIn: 300 }),
  publicUrl: (key) => `https://${bucket()}.s3.${region()}.amazonaws.com/${key}`,
  publicUrlPrefix: () => (bucket() ? `https://${bucket()}.s3.` : null),
  storeInvoice: async (key, html) => {
    await s3.send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: html, ContentType: 'text/html; charset=utf-8', ServerSideEncryption: 'AES256' }))
    return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket(), Key: key, ResponseContentDisposition: 'inline; filename=\"wintergear-invoice.html\"' }), { expiresIn: 300 })
  },
}
