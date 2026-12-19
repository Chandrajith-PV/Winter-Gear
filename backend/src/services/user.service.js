const userModel = require('../models/user.model')

/** Called after a user confirms their email: create their profile row. */
exports.createProfile = ({ sub, email, name, phone_number }) =>
  userModel.create({
    userId: sub,
    email,
    name,
    phone: phone_number || null,
    role: 'CUSTOMER',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
  })
