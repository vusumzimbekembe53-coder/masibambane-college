
const express = require('express')
const fs = require('fs')
const path = require('path')
const router = express.Router()

const TeacherAbsenceReport = require('../models/TeacherAbsenceReport')
const Staff = require('../models/Staff')

const {
  protect,
  authorize
} = require('../middleware/authMiddleware')

const {
  doctorsNoteUpload
} = require('../middleware/upload')

const {
  sendTeacherAbsenceNotification
} = require('../services/sendParentNotification')

const teacherAccess = [
  protect,
  authorize('teacher')
]

const adminAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

const absenceTypes = [
  'Sick Leave',
  'Personal Leave',
  'Family Responsibility',
  'Other'
]

const allowedStatuses = [
  'Pending',
  'Reviewed',
  'Approved',
  'Declined'
]

const privateUploadDirectory = path.resolve(
  __dirname,
  '../private_uploads'
)

// Handle doctor's note upload errors
const uploadDoctorsNote = (req, res, next) => {
  doctorsNoteUpload.single('doctorsNote')(req, res, error => {
    if (error) {
      return res.status(400).json({
        message:
          error.code === 'LIMIT_FILE_SIZE'
            ? "The doctor's note cannot exceed 5MB."
            : error.message || "Unable to upload the doctor's note."
      })
    }

    next()
  })
}

// Delete an uploaded file when submission fails
const removeUploadedFile = async file => {
  if (!file?.path) return

  try {
    await fs.promises.unlink(file.path)
  } catch (error) {
    console.error('Unable to remove uploaded file:', error.message)
  }
}

// Check actual file signatures
const validateDoctorsNote = async file => {
  if (!file) return true

  const handle = await fs.promises.open(file.path, 'r')

  try {
    const buffer = Buffer.alloc(8)
    const { bytesRead } = await handle.read(buffer, 0, 8, 0)
    const signature = buffer.subarray(0, bytesRead)

    if (file.mimetype === 'application/pdf') {
      return signature.subarray(0, 5).toString() === '%PDF-'
    }

    if (file.mimetype === 'image/jpeg') {
      return (
        signature.length >= 3 &&
        signature[0] === 0xff &&
        signature[1] === 0xd8 &&
        signature[2] === 0xff
      )
    }

    if (file.mimetype === 'image/png') {
      return (
        signature.length >= 8 &&
        signature.equals(
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        )
      )
    }

    return false
  } finally {
    await handle.close()
  }
}

// Remove private storage paths from API responses
const formatReport = report => {
  const data = report.toObject
    ? report.toObject()
    : { ...report }

  if (data.doctorsNote?.storagePath) {
    delete data.doctorsNote.storagePath

    data.doctorsNote.downloadUrl =
      `/api/teacher-absence/${data._id}/doctors-note`
  }

  return data
}

// TEACHER: Submit an absence report with an optional doctor's note
router.post(
  '/',
  ...teacherAccess,
  uploadDoctorsNote,
  async (req, res) => {
    try {
      const {
        absenceType,
        startDate,
        endDate,
        reason,
        additionalNotes
      } = req.body

      if (
        !absenceType ||
        !startDate ||
        !endDate ||
        typeof reason !== 'string' ||
        !reason.trim()
      ) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'Please complete all required fields.'
        })
      }

      if (!absenceTypes.includes(absenceType)) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'Please select a valid absence type.'
        })
      }

      const start = new Date(startDate)
      const end = new Date(endDate)

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())
      ) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'Please provide valid absence dates.'
        })
      }

      if (end < start) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'The end date cannot be before the start date.'
        })
      }

      if (reason.trim().length > 1500) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'The reason cannot exceed 1500 characters.'
        })
      }

      if (
        additionalNotes !== undefined &&
        typeof additionalNotes !== 'string'
      ) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'Additional notes must be text.'
        })
      }

      if (
        typeof additionalNotes === 'string' &&
        additionalNotes.length > 1500
      ) {
        await removeUploadedFile(req.file)

        return res.status(400).json({
          message: 'Additional notes cannot exceed 1500 characters.'
        })
      }

      // Verify the actual content of the uploaded file
      if (req.file) {
        let validFile = false

        try {
          validFile = await validateDoctorsNote(req.file)
        } catch (fileError) {
          console.error(
            'Doctor note validation error:',
            fileError.message
          )
        }

        if (!validFile) {
          await removeUploadedFile(req.file)

          return res.status(400).json({
            message: 'The uploaded file is not a valid PDF, JPG or PNG.'
          })
        }
      }

      const doctorsNote = req.file
        ? {
            fileName: req.file.filename,
            originalName: path.basename(req.file.originalname),
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            storagePath: req.file.path
          }
        : undefined

      const report = await TeacherAbsenceReport.create({
        teacher: req.staff._id,
        absenceType,
        startDate: start,
        endDate: end,
        reason: reason.trim(),
        additionalNotes: additionalNotes?.trim() || '',
        ...(doctorsNote ? { doctorsNote } : {})
      })

      // Notify administrators after saving the report.
      // Email failure must not undo the saved report.
      try {
        const administrators = await Staff.find({
          role: {
            $in: ['super_admin', 'principal', 'admin']
          },
          isActive: true
        }).select('firstName lastName email')

        await sendTeacherAbsenceNotification({
          administrators,
          teacher: req.staff,
          report
        })
      } catch (emailError) {
        console.error(
          'Teacher absence notification error:',
          emailError.message
        )
      }

      return res.status(201).json({
        message: 'Your absence report has been submitted successfully.',
        report: formatReport(report)
      })
    } catch (error) {
      await removeUploadedFile(req.file)

      console.error('Submit absence report error:', error.message)

      return res.status(500).json({
        message: 'Unable to submit your absence report.'
      })
    }
  }
)

// TEACHER: View their own absence reports
router.get('/my-reports', ...teacherAccess, async (req, res) => {
  try {
    const reports = await TeacherAbsenceReport.find({
      teacher: req.staff._id
    }).sort({ createdAt: -1 })

    return res.json(reports.map(formatReport))
  } catch (error) {
    console.error('Get teacher reports error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve your absence reports.'
    })
  }
})

// TEACHER AND ADMIN: Download a doctor's note
router.get(
  '/:id/doctors-note',
  protect,
  authorize('teacher', 'super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const report = await TeacherAbsenceReport.findById(req.params.id)

      if (!report) {
        return res.status(404).json({
          message: 'Absence report not found.'
        })
      }

      const isAdmin = [
        'super_admin',
        'principal',
        'admin'
      ].includes(req.staff.role)

      const isOwner =
        report.teacher.toString() === req.staff._id.toString()

      if (!isAdmin && !isOwner) {
        return res.status(403).json({
          message: 'You are not authorised to access this document.'
        })
      }

      const note = report.doctorsNote

      if (!note?.storagePath) {
        return res.status(404).json({
          message: "Doctor's note could not be found."
        })
      }

      const resolvedPath = path.resolve(note.storagePath)
      const relativePath = path.relative(
        privateUploadDirectory,
        resolvedPath
      )

      if (
        !relativePath ||
        relativePath.startsWith('..') ||
        path.isAbsolute(relativePath) ||
        !fs.existsSync(resolvedPath)
      ) {
        return res.status(404).json({
          message: "Doctor's note could not be found."
        })
      }

      res.setHeader('Content-Type', note.mimeType)
      res.setHeader('X-Content-Type-Options', 'nosniff')

      return res.download(
        resolvedPath,
        path.basename(note.originalName),
        error => {
          if (error && !res.headersSent) {
            console.error(
              "Doctor's note download error:",
              error.message
            )

            res.status(500).json({
              message: "Doctor's note could not be downloaded."
            })
          }
        }
      )
    } catch (error) {
      console.error(
        "Download doctor's note error:",
        error.message
      )

      return res.status(500).json({
        message: "Doctor's note could not be found."
      })
    }
  }
)

// ADMIN: View all teacher absence reports
router.get('/', ...adminAccess, async (req, res) => {
  try {
    const reports = await TeacherAbsenceReport.find()
      .populate('teacher', 'firstName lastName email')
      .populate('reviewedBy', 'firstName lastName')
      .sort({ createdAt: -1 })

    return res.json(reports.map(formatReport))
  } catch (error) {
    console.error('Get absence reports error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve absence reports.'
    })
  }
})

// ADMIN: Update an absence report status
router.patch('/:id/status', ...adminAccess, async (req, res) => {
  try {
    const { status } = req.body

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Please select a valid report status.'
      })
    }

    const report = await TeacherAbsenceReport.findById(
      req.params.id
    )

    if (!report) {
      return res.status(404).json({
        message: 'Absence report not found.'
      })
    }

    report.status = status
    report.reviewedBy = req.staff._id
    report.reviewedAt = new Date()

    await report.save()

    return res.json({
      message: 'Absence report status updated successfully.',
      report: formatReport(report)
    })
  } catch (error) {
    console.error('Update absence report error:', error.message)

    return res.status(500).json({
      message: 'Unable to update the absence report.'
    })
  }
})

module.exports = router
