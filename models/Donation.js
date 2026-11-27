
const mongoose = require('mongoose')

const donationSchema = new mongoose.Schema(
  {
    sponsor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sponsor',
      default: null
    },

    donorName: {
      type: String,
      required: true,
      trim: true
    },

    donorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },

    donorPhone: {
      type: String,
      trim: true,
      default: ''
    },

    donationType: {
      type: String,
      enum: ['Money', 'Goods', 'Services', 'Other'],
      required: true
    },

    amount: {
      type: Number,
      min: 0,
      default: 0
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    donationDate: {
      type: Date,
      default: Date.now
    },

    paymentMethod: {
      type: String,
      enum: ['Cash', 'EFT', 'Bank Transfer', 'Other', 'Not Applicable'],
      default: 'Not Applicable'
    },

    referenceNumber: {
      type: String,
      trim: true,
      default: ''
    },

    status: {
      type: String,
      enum: ['Pending', 'Received', 'Acknowledged', 'Cancelled'],
      default: 'Received'
    },

    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model('Donation', donationSchema)
