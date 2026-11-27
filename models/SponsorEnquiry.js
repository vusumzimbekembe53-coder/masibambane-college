
const mongoose = require('mongoose')

const sponsorEnquirySchema = new mongoose.Schema(
  {
    organizationName: {
      type: String,
      required: [true, 'Organisation name is required.'],
      trim: true,
      maxlength: 150
    },

    contactPerson: {
      type: String,
      required: [true, 'Contact person is required.'],
      trim: true,
      maxlength: 120
    },

    email: {
      type: String,
      required: [true, 'Email address is required.'],
      trim: true,
      lowercase: true,
      maxlength: 150
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ''
    },

    sponsorshipType: {
      type: String,
      enum: ['Monetary', 'Goods', 'Services', 'Mixed', 'Other'],
      required: true
    },

    contributionDescription: {
      type: String,
      required: [true, 'Please describe the proposed contribution.'],
      trim: true,
      maxlength: 2000
    },

    message: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: ''
    },

    status: {
      type: String,
      enum: ['New', 'Contacted', 'Approved', 'Declined'],
      default: 'New'
    },

    notes: {
      type: String,
      trim: true,
      default: ''
    },

    responseMessage: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: ''
    },

    convertedSponsor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sponsor',
      default: null
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model('SponsorEnquiry', sponsorEnquirySchema)
