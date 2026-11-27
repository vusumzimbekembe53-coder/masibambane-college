
const express = require('express')
const router = express.Router()
const crypto = require('crypto')
const fs = require('fs/promises')
const path = require('path')
const multer = require('multer')
const { rateLimit } = require('express-rate-limit')

const Application = require('../models/Application')
const upload = require('../middleware/upload')
const validateFiles = require('../middleware/validateFiles')
const { protect, authorize } = require('../middleware/authMiddleware')
const { sendParentNotification } = require('../services/sendParentNotification')

const applicationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many application submissions. Please try again later.'
  }
})

const documentFields = [
  { name: 'birthCertificate', maxCount: 1 },
  { name: 'parentID', maxCount: 1 },
  { name: 'schoolReport', maxCount: 1 },
  { name: 'proofOfResidence', maxCount: 1 },
  { name: 'transferCard', maxCount: 1 },
  { name: 'clearanceLetter', maxCount: 1 }
]

const uploadDocuments = upload.fields(documentFields)

const deleteUploadedFiles = async (files = []) => {
  await Promise.all(
    files.map(file =>
      fs.unlink(file.path).catch(() => {})
    )
  )
}

// Submit a new application
router.post(
  '/apply',
  applicationLimiter,
  (req, res, next) => {
    uploadDocuments(req, res, async (error) => {
      if (error) {
        const files = Object.values(req.files || {}).flat()

        await deleteUploadedFiles(files)

        if (error instanceof multer.MulterError) {
          if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
              message: 'Each document must be smaller than 5 MB.'
            })
          }

          if (
            error.code === 'LIMIT_FILE_COUNT' ||
            error.code === 'LIMIT_UNEXPECTED_FILE'
          ) {
            return res.status(400).json({
              message: 'Please upload no more than 6 documents and use the correct document fields.'
            })
          }

          return res.status(400).json({
            message: 'There was a problem uploading your documents. Please check your files and try again.'
          })
        }

        if (error.code === 'INVALID_FILE_TYPE') {
          return res.status(400).json({
            message: 'Only PDF, JPG and PNG files are allowed.'
          })
        }

        console.error('File upload error:', error.message)

        return res.status(500).json({
          message: 'Unable to upload your documents. Please try again.'
        })
      }

      next()
    })
  },
  validateFiles,
  async (req, res) => {
    const files = Object.values(req.files || {}).flat()

    try {
      const {
        learnerName,
        learnerSurname,
        dateOfBirth,
        gender,
        grade,
        previousSchool,
        parentName,
        parentSurname,
        relationship,
        phone,
        email,
        address,
        additionalInfo
      } = req.body

      if (
        !learnerName ||
        !learnerSurname ||
        !dateOfBirth ||
        !grade ||
        !parentName ||
        !parentSurname ||
        !relationship ||
        !phone ||
        !email ||
        !address
      ) {
        await deleteUploadedFiles(files)

        return res.status(400).json({
          message: 'Please complete all required application fields.'
        })
      }

      const documents = files.map(file => ({
        fieldName: file.fieldname,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        storagePath: file.path
      }))

      const application = new Application({
        referenceNumber: `MAS-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,

        learner: {
          name: learnerName,
          surname: learnerSurname,
          dateOfBirth,
          gender,
          grade,
          previousSchool
        },

        parent: {
          name: parentName,
          surname: parentSurname,
          relationship,
          phone,
          email,
          address
        },

        additionalInfo,
        documents
      })

     await application.save()

// Send application confirmation email
try {
  await sendParentNotification({
    email: application.parent.email,
    learnerName: `${application.learner.name} ${application.learner.surname}`,
    referenceNumber: application.referenceNumber,
    type: 'application_received'
  })
} catch (emailError) {
  console.error('Application confirmation email failed:', emailError.message)
}

return res.status(201).json({
  message: 'Application submitted successfully.',
  referenceNumber: application.referenceNumber,
  status: application.status
})

    } catch (error) {
      await deleteUploadedFiles(files)

      console.error('Application submission error:', error.message)

      return res.status(500).json({
        message: 'Unable to submit application. Please try again.'
      })
    }
  }
)

// Get all learner applications
router.get(
  '/',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const { status } = req.query
      const filter = {}

      if (status) {
        const allowedStatuses = [
          'Pending',
          'Under Review',
          'Approved',
          'Unsuccessful'
        ]

        if (!allowedStatuses.includes(status)) {
          return res.status(400).json({
            message: 'Invalid application status.'
          })
        }

        filter.status = status
      }

      const applications = await Application.find(filter)
        .select('-documents.storagePath')
        .sort({ createdAt: -1 })
        .lean()

      return res.status(200).json({
        count: applications.length,
        applications
      })

    } catch (error) {
      console.error('Fetch applications error:', error.message)

      return res.status(500).json({
        message: 'Unable to retrieve applications.'
      })
    }
  }
)


// Get admissions reports and statistics
router.get(
  '/reports',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const [
        totalApplications,
        pending,
        underReview,
        approved,
        unsuccessful,
        applicationsByGrade
      ] = await Promise.all([
        Application.countDocuments(),
        Application.countDocuments({ status: 'Pending' }),
        Application.countDocuments({ status: 'Under Review' }),
        Application.countDocuments({ status: 'Approved' }),
        Application.countDocuments({ status: 'Unsuccessful' }),

        Application.aggregate([
          {
            $group: {
              _id: '$learner.grade',
              total: { $sum: 1 }
            }
          },
          {
            $sort: { _id: 1 }
          },
          {
            $project: {
              _id: 0,
              grade: '$_id',
              total: 1
            }
          }
        ])
      ])

      return res.status(200).json({
        message: 'Admissions reports retrieved successfully.',
        reports: {
          totalApplications,
          pending,
          underReview,
          approved,
          unsuccessful,
          applicationsByGrade
        }
      })

    } catch (error) {
      console.error('Admissions reports error:', error.message)

      return res.status(500).json({
        message: 'Unable to retrieve admissions reports.'
      })
    }
  }
)


// Securely open or download an application document
router.get(
  '/:id/documents/:documentIndex',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const { id, documentIndex } = req.params

      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          message: 'Invalid application ID.'
        })
      }

      if (!/^\d+$/.test(documentIndex)) {
        return res.status(400).json({
          message: 'Invalid document index.'
        })
      }

      const index = Number(documentIndex)

      const application = await Application.findById(id)

      if (!application) {
        return res.status(404).json({
          message: 'Application not found.'
        })
      }

      const document = application.documents[index]

      if (!document || !document.storagePath) {
        return res.status(404).json({
          message: 'Document not found.'
        })
      }

      const allowedMimeTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png'
      ]

      if (!allowedMimeTypes.includes(document.mimeType)) {
        return res.status(403).json({
          message: 'This document type is not permitted.'
        })
      }

      const absolutePath = path.resolve(document.storagePath)

      const fileStats = await fs.stat(absolutePath)

      if (!fileStats.isFile()) {
        return res.status(404).json({
          message: 'Document file not found.'
        })
      }

      const download = req.query.download === 'true'

      const safeFilename = path
        .basename(document.originalName || 'application-document')
        .replace(/[^a-zA-Z0-9._-]/g, '_')

      res.setHeader('Content-Type', document.mimeType)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'private, no-store')
      res.setHeader(
        'Content-Disposition',
        `${download ? 'attachment' : 'inline'}; filename="${safeFilename}"`
      )

      return res.sendFile(absolutePath, error => {
        if (error) {
          console.error('Document delivery error:', error.message)

          if (!res.headersSent) {
            res.status(500).json({
              message: 'Unable to open this document.'
            })
          }
        }
      })

    } catch (error) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({
          message: 'Document file not found.'
        })
      }

      console.error('Document access error:', error.message)

      return res.status(500).json({
        message: 'Unable to retrieve this document.'
      })
    }
  }
)



// Update application status

router.patch(
  '/:id/status',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const { id } = req.params
      const { status } = req.body

      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          message: 'Invalid application ID.'
        })
      }

      const allowedStatuses = [
        'Pending',
        'Under Review',
        'Approved',
        'Unsuccessful'
      ]

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid application status.'
        })
      }

      const existingApplication = await Application.findById(id)

      if (!existingApplication) {
        return res.status(404).json({
          message: 'Application not found.'
        })
      }

      const oldStatus = existingApplication.status

      existingApplication.status = status
      await existingApplication.save()

      if (oldStatus !== status) {
        try {
          await sendParentNotification({
            email: existingApplication.parent.email,
            learnerName: `${existingApplication.learner.name} ${existingApplication.learner.surname}`,
            referenceNumber: existingApplication.referenceNumber,
            type: 'status_update',
            status
          })
        } catch (emailError) {
          console.error('Status notification email failed:', emailError.message)
        }
      }

      const application = await Application.findById(id)
        .select('-documents.storagePath')

      return res.status(200).json({
        message: 'Application status updated successfully.',
        application
      })

    } catch (error) {
      console.error('Update application status error:', error.message)

      return res.status(500).json({
        message: 'Unable to update application status.'
      })
    }
  }
)


// Update outstanding documents

router.patch(
  '/:id/outstanding-documents',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const { id } = req.params
      const { outstandingDocuments } = req.body

      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          message: 'Invalid application ID.'
        })
      }

      if (
        !Array.isArray(outstandingDocuments) ||
        !outstandingDocuments.every(
          document =>
            typeof document === 'string' &&
            document.trim().length > 0
        )
      ) {
        return res.status(400).json({
          message: 'Please provide a valid list of outstanding documents.'
        })
      }

      const allowedDocuments = [
        'birthCertificate',
        'parentID',
        'schoolReport',
        'proofOfResidence',
        'transferCard',
        'clearanceLetter'
      ]

      const uniqueDocuments = [...new Set(
        outstandingDocuments.map(document => document.trim())
      )]

      if (!uniqueDocuments.every(
        document => allowedDocuments.includes(document)
      )) {
        return res.status(400).json({
          message: 'One or more document types are invalid.'
        })
      }

      const existingApplication = await Application.findById(id)

      if (!existingApplication) {
        return res.status(404).json({
          message: 'Application not found.'
        })
      }

      const previousDocuments = [
        ...existingApplication.outstandingDocuments
      ]

      const documentsChanged =
        JSON.stringify([...previousDocuments].sort()) !==
        JSON.stringify([...uniqueDocuments].sort())

      existingApplication.outstandingDocuments = uniqueDocuments

      await existingApplication.save()

      // Send an email only when the outstanding documents change
      if (documentsChanged && uniqueDocuments.length > 0) {
        const documentNames = {
          birthCertificate: 'Birth Certificate',
          parentID: 'Parent/Guardian ID',
          schoolReport: 'School Report',
          proofOfResidence: 'Proof of Residence',
          transferCard: 'Transfer Card',
          clearanceLetter: 'Clearance Letter'
        }

        try {
          await sendParentNotification({
            email: existingApplication.parent.email,
            learnerName: `${existingApplication.learner.name} ${existingApplication.learner.surname}`,
            referenceNumber: existingApplication.referenceNumber,
            type: 'outstanding_documents',
            outstandingDocuments: uniqueDocuments.map(
              document => documentNames[document]
            )
          })
        } catch (emailError) {
          console.error(
            'Outstanding documents email failed:',
            emailError.message
          )
        }
      }

      const application = await Application.findById(id)
        .select('-documents.storagePath')

      return res.status(200).json({
        message: 'Outstanding documents updated successfully.',
        application
      })

    } catch (error) {
      console.error(
        'Outstanding documents update error:',
        error.message
      )

      return res.status(500).json({
        message: 'Unable to update outstanding documents.'
      })
    }
  }
)



// Get one learner application by ID
router.get(
  '/:id',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const { id } = req.params

      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          message: 'Invalid application ID.'
        })
      }

      const application = await Application.findById(id)
        .select('-documents.storagePath')
        .lean()

      if (!application) {
        return res.status(404).json({
          message: 'Application not found.'
        })
      }

      return res.status(200).json({
        message: 'Application retrieved successfully.',
        application
      })

    } catch (error) {
      console.error('Fetch application details error:', error.message)

      return res.status(500).json({
        message: 'Unable to retrieve application details.'
      })
    }
  }
)

module.exports = router
