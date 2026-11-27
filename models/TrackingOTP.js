
const mongoose = require('mongoose')

const trackingOTPSchema = new mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true,
    index: true
  },

  codeHash: {
    type: String,
    required: true
  },

  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }
  },

  attempts: {
    type: Number,
    default: 0
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
})

module.exports = mongoose.model('TrackingOTP', trackingOTPSchema)
