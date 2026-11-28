
const express = require('express')
const router = express.Router()

const GalleryImage = require('../models/GalleryImage')
const cloudinary = require('../config/cloudinary')
const galleryUpload = require('../middleware/galleryUpload')
const { protect, authorize } = require('../middleware/authMiddleware')

const managementAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

// GET: Public gallery images
router.get('/', async (req, res) => {
  try {
    const images = await GalleryImage.find()
      .sort({ createdAt: -1 })
      .select('-cloudinaryPublicId -uploadedBy')

    res.status(200).json({
      images
    })
  } catch (error) {
    console.error('Gallery fetch error:', error.message)

    res.status(500).json({
      message: 'Unable to load gallery images.'
    })
  }
})

// POST: Upload gallery image
router.post(
  '/',
  ...managementAccess,
  (req, res, next) => {
    galleryUpload.single('image')(req, res, (error) => {
      if (error) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            message: 'Image must not exceed 5MB.'
          })
        }

        if (error.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            message: 'Please upload one image at a time.'
          })
        }

        if (error.code === 'INVALID_FILE_TYPE') {
          return res.status(400).json({
            message: 'Only JPG, PNG and WebP images are allowed.'
          })
        }

        return res.status(400).json({
          message: error.message || 'Image upload failed.'
        })
      }

      next()
    })
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'Please select an image.'
        })
      }

      const caption = String(req.body.caption || '').trim()

      if (caption.length > 200) {
        return res.status(400).json({
          message: 'Caption cannot exceed 200 characters.'
        })
      }

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'masibambane-college/gallery',
            resource_type: 'image'
          },
          (error, uploadResult) => {
            if (error) {
              return reject(error)
            }

            resolve(uploadResult)
          }
        )

        stream.end(req.file.buffer)
      })

      const image = await GalleryImage.create({
        imageUrl: result.secure_url,
        cloudinaryPublicId: result.public_id,
        caption,
        uploadedBy: req.staff._id
      })

      res.status(201).json({
        message: 'Gallery image uploaded successfully.',
        image: {
          _id: image._id,
          imageUrl: image.imageUrl,
          caption: image.caption,
          createdAt: image.createdAt
        }
      })
    } catch (error) {
      console.error('Gallery upload error:', error.message)

      res.status(500).json({
        message: 'Unable to upload gallery image.'
      })
    }
  }
)

// DELETE: Remove gallery image
router.delete(
  '/:id',
  ...managementAccess,
  async (req, res) => {
    try {
      const image = await GalleryImage.findById(req.params.id)

      if (!image) {
        return res.status(404).json({
          message: 'Gallery image not found.'
        })
      }

      await cloudinary.uploader.destroy(
        image.cloudinaryPublicId,
        {
          resource_type: 'image'
        }
      )

      await GalleryImage.findByIdAndDelete(image._id)

      res.status(200).json({
        message: 'Gallery image deleted successfully.'
      })
    } catch (error) {
      console.error('Gallery deletion error:', error.message)

      res.status(500).json({
        message: 'Unable to delete gallery image.'
      })
    }
  }
)

module.exports = router
