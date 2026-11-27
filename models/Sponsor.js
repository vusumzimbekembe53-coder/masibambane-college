
const mongoose = require('mongoose')

const sponsorSchema = new mongoose.Schema(
  {
    organizationName: {
      type: String,
      required: true,
      trim: true
    },

    contactPerson: {
      type: String,
      trim: true,
      default: ''
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },

    phone: {
      type: String,
      trim: true,
      default: ''
    },

    website: {
      type: String,
      trim: true,
      default: ''
    },

    address: {
      type: String,
      trim: true,
      default: ''
    },

    sponsorshipType: {
      type: String,
      enum: ['Monetary', 'Goods', 'Services', 'Mixed', 'Other'],
      default: 'Other'
    },

    description: {
      type: String,
      trim: true,
      default: ''
    },

    status: {
      type: String,
      enum: ['Prospective', 'Active', 'Inactive'],
      default: 'Prospective'
    },

    isPublic: {
      type: Boolean,
      default: false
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

module.exports = mongoose.model('Sponsor', sponsorSchema)
