
const mongoose = require('mongoose')

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required.'],
      trim: true,
      maxlength: 150
    },

    content: {
      type: String,
      required: [true, 'Announcement content is required.'],
      trim: true,
      maxlength: 10000
    },

    category: {
      type: String,
      enum: ['General', 'Academic', 'Events', 'Urgent'],
      default: 'General'
    },

    audience: {
      type: String,
      enum: ['Everyone', 'Teachers', 'Parents'],
      default: 'Everyone'
    },

    status: {
      type: String,
      enum: ['Draft', 'Published'],
      default: 'Draft'
    },

    publishDate: {
      type: Date,
      default: Date.now
    },

    expiryDate: {
      type: Date,
      default: null
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model('Announcement', announcementSchema)
