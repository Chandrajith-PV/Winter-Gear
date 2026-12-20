const reviewModel = require('../models/review.model')
const bookingModel = require('../models/shopBooking.model')
const shopModel = require('../models/shop.model')
const { badRequest, conflict, notFound } = require('../utils/errors')

exports.createReview = async (user, input = {}) => {
  const rating = Number(input.rating)
  const comment = String(input.comment || '').trim()
  if (!input.shopBookingId || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000) throw badRequest('Provide a booking, a rating from 1 to 5, and a comment up to 1000 characters')
  const booking = await bookingModel.findById(input.shopBookingId)
  if (!booking || booking.customerId !== user.userId) throw notFound('Booking not found')
  if (booking.bookingStatus !== 'RETURNED') throw conflict('You can review a booking after the items have been returned')
  if ((await reviewModel.findByShop(booking.shopId)).some((r) => r.shopBookingId === booking.shopBookingId)) throw conflict('You have already reviewed this booking')
  const review = { reviewId: `REVIEW#${booking.shopBookingId}`, customerId: user.userId, shopId: booking.shopId, shopBookingId: booking.shopBookingId, rating, comment, createdAt: new Date().toISOString() }
  await reviewModel.create(review)
  const allReviews = await reviewModel.findByShop(booking.shopId)
  const average = allReviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / Math.max(allReviews.length, 1)
  await shopModel.update(booking.shopId, { rating: Number(average.toFixed(2)), reviewCount: allReviews.length })
  return review
}
exports.listShopReviews = async (shopId) => ({ items: (await reviewModel.findByShop(shopId)).sort((a,b) => b.createdAt.localeCompare(a.createdAt)) })
