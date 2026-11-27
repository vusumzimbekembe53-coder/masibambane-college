
const multer = require('multer')
const path = require('path')
const crypto = require('crypto')

const uploadDirectory = path.join(__dirname, '../private_uploads')

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory)
  },

  filename: (req, file, cb) => {
    const uniqueName = crypto.randomBytes(16).toString('hex')
    const extension = path.extname(file.originalname).toLowerCase()

    cb(null, `${uniqueName}${extension}`)
  }
})

// Existing admissions formats
const admissionAllowedTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png'
]

// Existing school document formats
const schoolDocumentAllowedTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]

// Assessment formats: PDF and Word only
const assessmentAllowedTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

// Doctor's notes: PDF and images only
const doctorsNoteAllowedTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png'
]

const createFileFilter = allowedTypes => {
  return (req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error('This file type is not allowed.')
      error.code = 'INVALID_FILE_TYPE'

      return cb(error)
    }

    cb(null, true)
  }
}

// Admissions upload: unchanged restrictions
const upload = multer({
  storage,
  fileFilter: createFileFilter(admissionAllowedTypes),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 6
  }
})

// School documents: unchanged restrictions
const schoolDocumentUpload = multer({
  storage,
  fileFilter: createFileFilter(schoolDocumentAllowedTypes),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  }
})

// Assessment documents: one PDF or Word file, maximum 10MB
const assessmentUpload = multer({
  storage,
  fileFilter: createFileFilter(assessmentAllowedTypes),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  }
})

// Doctor's note: optional, one PDF or image, maximum 5MB
const doctorsNoteUpload = multer({
  storage,
  fileFilter: createFileFilter(doctorsNoteAllowedTypes),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
})

module.exports = upload
module.exports.schoolDocumentUpload = schoolDocumentUpload
module.exports.assessmentUpload = assessmentUpload
module.exports.doctorsNoteUpload = doctorsNoteUpload
