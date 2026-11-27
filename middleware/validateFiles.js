
const fs = require('fs/promises')
const path = require('path')

const admissionAllowedExtensions = {
  'application/pdf': '.pdf',
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': '.png'
}

const schoolAllowedExtensions = {
  ...admissionAllowedExtensions,
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx'
}

// Assessment documents: PDF and Word only
const assessmentAllowedExtensions = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx'
}

const getUploadedFiles = req => [
  ...Object.values(req.files || {}).flat(),
  ...(req.file ? [req.file] : [])
]

const cleanupFiles = async files => {
  await Promise.all(
    files.map(file =>
      fs.unlink(file.path).catch(() => {})
    )
  )
}

const hasValidSignature = (mimeType, signature) => {
  if (mimeType === 'application/pdf') {
    return signature.subarray(0, 5).toString() === '%PDF-'
  }

  if (mimeType === 'image/jpeg') {
    return (
      signature.length >= 3 &&
      signature[0] === 0xff &&
      signature[1] === 0xd8 &&
      signature[2] === 0xff
    )
  }

  if (mimeType === 'image/png') {
    return signature.equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  }

  // Older Word, Excel and PowerPoint formats
  const isLegacyOffice =
    signature.length >= 8 &&
    signature.equals(
      Buffer.from([
        0xd0, 0xcf, 0x11, 0xe0,
        0xa1, 0xb1, 0x1a, 0xe1
      ])
    )

  if (
    mimeType === 'application/msword' ||
    mimeType === 'application/vnd.ms-excel' ||
    mimeType === 'application/vnd.ms-powerpoint'
  ) {
    return isLegacyOffice
  }

  // Modern DOCX, XLSX and PPTX formats use ZIP containers
  const isZip =
    signature.length >= 4 &&
    signature[0] === 0x50 &&
    signature[1] === 0x4b &&
    (
      (
        signature[2] === 0x03 &&
        signature[3] === 0x04
      ) ||
      (
        signature[2] === 0x05 &&
        signature[3] === 0x06
      ) ||
      (
        signature[2] === 0x07 &&
        signature[3] === 0x08
      )
    )

  return isZip
}

const createFileValidator = allowedExtensions => {
  return async (req, res, next) => {
    const files = getUploadedFiles(req)

    try {
      for (const file of files) {
        const extension = path.extname(file.originalname).toLowerCase()
        const expectedExtensions = allowedExtensions[file.mimetype]

        const validExtension = Array.isArray(expectedExtensions)
          ? expectedExtensions.includes(extension)
          : expectedExtensions === extension

        if (!expectedExtensions || !validExtension) {
          await cleanupFiles(files)

          return res.status(400).json({
            message: `File extension does not match the allowed format: ${file.originalname}`
          })
        }

        const handle = await fs.open(file.path, 'r')

        let signature

        try {
          const buffer = Buffer.alloc(8)
          const { bytesRead } = await handle.read(buffer, 0, 8, 0)
          signature = buffer.subarray(0, bytesRead)
        } finally {
          await handle.close()
        }

        if (!hasValidSignature(file.mimetype, signature)) {
          await cleanupFiles(files)

          return res.status(400).json({
            message: `Invalid file content: ${file.originalname}`
          })
        }
      }

      return next()
    } catch (error) {
      await cleanupFiles(files)

      console.error('Document validation error:', error.message)

      return res.status(500).json({
        message: 'Unable to validate uploaded documents.'
      })
    }
  }
}

// Existing admissions validator
const validateFiles = createFileValidator(admissionAllowedExtensions)

// Existing school document validator
const validateSchoolDocumentFiles = createFileValidator(
  schoolAllowedExtensions
)

// Assessment document validator
const validateAssessmentFile = createFileValidator(
  assessmentAllowedExtensions
)

module.exports = validateFiles
module.exports.validateSchoolDocumentFiles = validateSchoolDocumentFiles
module.exports.validateAssessmentFile = validateAssessmentFile
