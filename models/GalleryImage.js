
const mongoose = require('mongoose')

const galleryImageSchema = new mongoose.Schema(
  {
    imageUrl: {
      type: String,
      required: true
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
      unique: true
    },
    caption: {
      type: String,
      trim: true,
      default: ''
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model('GalleryImage', galleryImageSchema)
