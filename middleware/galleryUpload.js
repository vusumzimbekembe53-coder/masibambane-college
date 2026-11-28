
const multer = require('multer')

const storage = multer.memoryStorage()

const allowedTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

const fileFilter = (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    return cb(null, true)
  }

  const error = new Error('Only JPG, PNG and WebP images are allowed.')
  error.code = 'INVALID_FILE_TYPE'
  cb(error)
}

const galleryUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
})

module.exports = galleryUpload
