
const express = require('express')
const mongoose = require('mongoose')
const fs = require('fs/promises')
const path = require('path')

const Assessment = require('../models/Assessment')
const Learner = require('../models/Learner')
const Staff = require('../models/Staff')
const TeacherAssignment = require('../models/TeacherAssignment')

const { protect, authorize } = require('../middleware/authMiddleware')

const {
  assessmentUpload
} = require('../middleware/upload')

const {
  validateAssessmentFile
} = require('../middleware/validateFiles')

const router = express.Router()

const adminAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

const teacherAccess = [
  protect,
  authorize('teacher')
]

const grades = [
  'Grade R',
  'Grade 1', 'Grade 2', 'Grade 3',
  'Grade 4', 'Grade 5', 'Grade 6',
  'Grade 7', 'Grade 8', 'Grade 9',
  'Grade 10', 'Grade 11', 'Grade 12'
]

const uploadDirectory = path.resolve(
  __dirname,
  '../private_uploads'
)

// Remove an uploaded file if an operation fails
const cleanupUploadedFile = async file => {
  if (file?.path) {
    await fs.unlink(file.path).catch(() => {})
  }
}

// Safely locate an assessment document
const getSafeFilePath = storagePath => {
  if (
    !storagePath ||
    path.basename(storagePath) !== storagePath
  ) {
    return null
  }

  const filePath = path.resolve(uploadDirectory, storagePath)

  if (!filePath.startsWith(`${uploadDirectory}${path.sep}`)) {
    return null
  }

  return filePath
}

// Handle Multer errors
const handleAssessmentUpload = (req, res, next) => {
  assessmentUpload.single('document')(req, res, error => {
    if (error) {
      let message = 'Unable to upload the assessment document.'

      if (error.code === 'LIMIT_FILE_SIZE') {
        message = 'The assessment document must not exceed 10MB.'
      } else if (error.code === 'LIMIT_FILE_COUNT') {
        message = 'Only one assessment document can be uploaded.'
      } else if (
        error.code === 'LIMIT_UNEXPECTED_FILE' ||
        error.code === 'INVALID_FILE_TYPE'
      ) {
        message = 'Only PDF, DOC and DOCX files are allowed.'
      }

      return res.status(400).json({ message })
    }

    next()
  })
}

// Validate common assessment fields
const validateAssessmentFields = ({
  title,
  grade,
  className,
  subject,
  term,
  academicYear,
  maximumMark,
  assessmentDate
}) => {
  if (
    !title ||
    !grade ||
    !className ||
    !subject ||
    term === undefined ||
    academicYear === undefined ||
    maximumMark === undefined
  ) {
    return 'Please complete all required assessment fields.'
  }

  if (!grades.includes(grade)) {
    return 'Please select a valid grade.'
  }

  if (
    !Number.isInteger(Number(term)) ||
    Number(term) < 1 ||
    Number(term) > 4
  ) {
    return 'Term must be between 1 and 4.'
  }

  if (
    !Number.isInteger(Number(academicYear)) ||
    Number(academicYear) < 2020 ||
    Number(academicYear) > 2100
  ) {
    return 'Please enter a valid academic year.'
  }

  if (
    !Number.isFinite(Number(maximumMark)) ||
    Number(maximumMark) <= 0
  ) {
    return 'Maximum mark must be greater than zero.'
  }

  if (
    assessmentDate &&
    Number.isNaN(Date.parse(assessmentDate))
  ) {
    return 'Please enter a valid assessment date.'
  }

  return null
}

// Validate the selected teacher and their teaching assignment
const validateAssignedTeacher = async ({
  assignedTeacher,
  grade,
  className,
  subject,
  academicYear
}) => {
  if (!assignedTeacher) {
    return {
      error: 'Please select a teacher for this assessment.'
    }
  }

  if (!mongoose.Types.ObjectId.isValid(assignedTeacher)) {
    return {
      error: 'The selected teacher is invalid.'
    }
  }

  const teacher = await Staff.findOne({
    _id: assignedTeacher,
    role: 'teacher',
    isActive: true
  })

  if (!teacher) {
    return {
      error: 'The selected teacher does not exist or is inactive.'
    }
  }

  const teacherAssignment = await TeacherAssignment.findOne({
    teacher: teacher._id,
    grade,
    className,
    subject,
    academicYear: String(academicYear),
    isActive: true
  })

  if (!teacherAssignment) {
    return {
      error:
        'The selected teacher does not have an active assignment for this grade, class, subject and academic year.'
    }
  }

  return {
    teacher
  }
}

// GET all assessments for administrators
router.get('/', adminAccess, async (req, res) => {
  try {
    const {
      grade,
      className,
      subject,
      term,
      academicYear,
      status
    } = req.query

    const filter = {}

    if (grade) filter.grade = grade
    if (className) filter.className = className
    if (subject) filter.subject = subject
    if (term) filter.term = Number(term)
    if (academicYear) filter.academicYear = Number(academicYear)
    if (status) filter.status = status

    const assessments = await Assessment.find(filter)
      .populate('createdBy', 'firstName lastName')
      .populate('assignedTeacher', 'firstName lastName email')
      .sort({
        academicYear: -1,
        term: 1,
        createdAt: -1
      })

    res.json({
      count: assessments.length,
      assessments
    })
  } catch (error) {
    console.error('Get assessments error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve assessments.'
    })
  }
})

// GET assessments assigned specifically to the logged-in teacher
router.get('/teacher', teacherAccess, async (req, res) => {
  try {
    const assessments = await Assessment.find({
      assignedTeacher: req.staff._id
    })
      .populate('createdBy', 'firstName lastName')
      .populate('assignedTeacher', 'firstName lastName')
      .sort({
        academicYear: -1,
        term: 1,
        createdAt: -1
      })

    res.json({
      count: assessments.length,
      assessments
    })
  } catch (error) {
    console.error('Get teacher assessments error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve your assigned assessments.'
    })
  }
})

// GET one assessment
router.get('/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid assessment ID.'
      })
    }

    const assessment = await Assessment.findById(req.params.id)
      .populate('createdBy', 'firstName lastName')
      .populate('assignedTeacher', 'firstName lastName email')

    if (!assessment) {
      return res.status(404).json({
        message: 'Assessment not found.'
      })
    }

    res.json({ assessment })
  } catch (error) {
    console.error('Get assessment error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve assessment.'
    })
  }
})

// CREATE assessment with optional document
router.post(
  '/',
  adminAccess,
  handleAssessmentUpload,
  validateAssessmentFile,
  async (req, res) => {
    try {
      const {
        title,
        description,
        grade,
        className,
        subject,
        assignedTeacher,
        term,
        academicYear,
        maximumMark,
        assessmentDate
      } = req.body

      const validationError = validateAssessmentFields({
        title,
        grade,
        className,
        subject,
        term,
        academicYear,
        maximumMark,
        assessmentDate
      })

      if (validationError) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: validationError
        })
      }

      const cleanTitle = title.trim()
      const cleanClassName = className.trim()
      const cleanSubject = subject.trim()

      if (!cleanTitle || !cleanClassName || !cleanSubject) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: 'Title, class and subject cannot be empty.'
        })
      }

      const teacherValidation = await validateAssignedTeacher({
        assignedTeacher,
        grade,
        className: cleanClassName,
        subject: cleanSubject,
        academicYear
      })

      if (teacherValidation.error) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: teacherValidation.error
        })
      }

      const learnersExist = await Learner.exists({
        grade,
        className: cleanClassName,
        status: 'Active'
      })

      if (!learnersExist) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: 'There are no active learners in the selected class.'
        })
      }

      const document = req.file
        ? {
            fileName: req.file.filename,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            storagePath: req.file.filename,
            uploadedAt: new Date()
          }
        : undefined

      const assessment = await Assessment.create({
        title: cleanTitle,
        description: description?.trim() || '',
        grade,
        className: cleanClassName,
        subject: cleanSubject,
        assignedTeacher: teacherValidation.teacher._id,
        term: Number(term),
        academicYear: Number(academicYear),
        maximumMark: Number(maximumMark),
        assessmentDate: assessmentDate || null,
        document,
        createdBy: req.staff._id
      })

      await assessment.populate(
        'assignedTeacher',
        'firstName lastName email'
      )

      res.status(201).json({
        message: 'Assessment created successfully.',
        assessment
      })
    } catch (error) {
      await cleanupUploadedFile(req.file)

      console.error('Create assessment error:', error.message)

      res.status(500).json({
        message: 'Unable to create assessment.'
      })
    }
  }
)

// UPDATE assessment and optionally replace its document
router.patch(
  '/:id',
  adminAccess,
  handleAssessmentUpload,
  validateAssessmentFile,
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: 'Invalid assessment ID.'
        })
      }

      const assessment = await Assessment.findById(req.params.id)

      if (!assessment) {
        await cleanupUploadedFile(req.file)

        return res.status(404).json({
          message: 'Assessment not found.'
        })
      }

      if (assessment.status !== 'Open') {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: 'Only open assessments can be edited.'
        })
      }

      const allowedFields = [
        'title',
        'description',
        'grade',
        'className',
        'subject',
        'term',
        'academicYear',
        'maximumMark',
        'assessmentDate'
      ]

      const updatedValues = {}

      for (const field of allowedFields) {
        updatedValues[field] =
          req.body[field] !== undefined
            ? req.body[field]
            : assessment[field]
      }

      const validationError = validateAssessmentFields({
        ...updatedValues
      })

      if (validationError) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: validationError
        })
      }

      updatedValues.title = updatedValues.title.trim()
      updatedValues.className = updatedValues.className.trim()
      updatedValues.subject = updatedValues.subject.trim()
      updatedValues.description =
        updatedValues.description?.trim() || ''

      if (
        !updatedValues.title ||
        !updatedValues.className ||
        !updatedValues.subject
      ) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: 'Title, class and subject cannot be empty.'
        })
      }

      updatedValues.term = Number(updatedValues.term)
      updatedValues.academicYear = Number(updatedValues.academicYear)

      updatedValues.maximumMark = Number(
        updatedValues.maximumMark
      )

      if (updatedValues.assessmentDate === '') {
        updatedValues.assessmentDate = null
      }

      const selectedTeacher =
        req.body.assignedTeacher || assessment.assignedTeacher

      const teacherValidation = await validateAssignedTeacher({
        assignedTeacher: selectedTeacher,
        grade: updatedValues.grade,
        className: updatedValues.className,
        subject: updatedValues.subject,
        academicYear: updatedValues.academicYear
      })

      if (teacherValidation.error) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: teacherValidation.error
        })
      }

      const learnersExist = await Learner.exists({
        grade: updatedValues.grade,
        className: updatedValues.className,
        status: 'Active'
      })

      if (!learnersExist) {
        await cleanupUploadedFile(req.file)

        return res.status(400).json({
          message: 'There are no active learners in the selected class.'
        })
      }

      const oldStoragePath = assessment.document?.storagePath

      for (const field of allowedFields) {
        assessment[field] = updatedValues[field]
      }

      assessment.assignedTeacher = teacherValidation.teacher._id

      if (req.file) {
        assessment.document = {
          fileName: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          storagePath: req.file.filename,
          uploadedAt: new Date()
        }
      } else if (req.body.removeDocument === 'true') {
        assessment.document = {
          fileName: null,
          originalName: null,
          mimeType: null,
          fileSize: null,
          storagePath: null,
          uploadedAt: null
        }
      }

      await assessment.save()

      // Delete the previous file only after the database save succeeds
      if (
        oldStoragePath &&
        (req.file || req.body.removeDocument === 'true')
      ) {
        const oldFilePath = getSafeFilePath(oldStoragePath)

        if (oldFilePath) {
          await fs.unlink(oldFilePath).catch(error => {
            console.error(
              'Old assessment document cleanup error:',
              error.message
            )
          })
        }
      }

      await assessment.populate(
        'assignedTeacher',
        'firstName lastName email'
      )

      res.json({
        message: 'Assessment updated successfully.',
        assessment
      })
    } catch (error) {
      await cleanupUploadedFile(req.file)

      console.error('Update assessment error:', error.message)

      res.status(400).json({
        message: error.message || 'Unable to update assessment.'
      })
    }
  }
)



// DOWNLOAD or view assessment document
router.get(
  '/:id/file',
  protect,
  authorize('super_admin', 'principal', 'admin', 'teacher'),
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          message: 'Invalid assessment ID.'
        })
      }

      const assessment = await Assessment.findById(req.params.id)

      if (!assessment) {
        return res.status(404).json({
          message: 'Assessment not found.'
        })
      }

      // Teachers may only download assessments assigned to them
      if (
        req.staff.role === 'teacher' &&
        assessment.assignedTeacher?.toString() !== req.staff._id.toString()
      ) {
        return res.status(403).json({
          message: 'You are not authorised to download this assessment document.'
        })
      }

      if (!assessment.document?.storagePath) {
        return res.status(404).json({
          message: 'Assessment document not found.'
        })
      }

      const filePath = getSafeFilePath(
        assessment.document.storagePath
      )

      if (!filePath) {
        return res.status(400).json({
          message: 'Invalid assessment document path.'
        })
      }

      await fs.access(filePath)

      const originalName = assessment.document.originalName ||
        'assessment-document'

      const disposition =
        req.query.download === 'false' ? 'inline' : 'attachment'

      res.setHeader(
        'Content-Type',
        assessment.document.mimeType || 'application/octet-stream'
      )

      res.setHeader(
        'Content-Disposition',
        `${disposition}; filename*=UTF-8''${encodeURIComponent(originalName)}`
      )

      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'private, no-store')

      res.sendFile(filePath)
    } catch (error) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({
          message: 'The assessment document could not be found on the server.'
        })
      }

      console.error('Assessment document download error:', error.message)

      res.status(500).json({
        message: 'Unable to retrieve the assessment document.'
      })
    }
  }
)


// REMOVE assessment document
router.delete('/:id/file', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid assessment ID.'
      })
    }

    const assessment = await Assessment.findById(req.params.id)

    if (!assessment) {
      return res.status(404).json({
        message: 'Assessment not found.'
      })
    }

    if (assessment.status !== 'Open') {
      return res.status(400).json({
        message: 'Only open assessments can have their documents removed.'
      })
    }

    const oldStoragePath = assessment.document?.storagePath

    if (!oldStoragePath) {
      return res.status(404).json({
        message: 'This assessment does not have an attached document.'
      })
    }

    assessment.document = {
      fileName: null,
      originalName: null,
      mimeType: null,
      fileSize: null,
      storagePath: null,
      uploadedAt: null
    }

    await assessment.save()

    const oldFilePath = getSafeFilePath(oldStoragePath)

    if (oldFilePath) {
      await fs.unlink(oldFilePath).catch(error => {
        console.error(
          'Assessment document removal error:',
          error.message
        )
      })
    }

    res.json({
      message: 'Assessment document removed successfully.',
      assessment
    })
  } catch (error) {
    console.error('Remove assessment document error:', error.message)

    res.status(500).json({
      message: 'Unable to remove the assessment document.'
    })
  }
})

// CLOSE or archive assessment
router.patch('/:id/status', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid assessment ID.'
      })
    }

    const { status } = req.body

    if (!['Open', 'Closed', 'Archived'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid assessment status.'
      })
    }

    const assessment = await Assessment.findById(req.params.id)

    if (!assessment) {
      return res.status(404).json({
        message: 'Assessment not found.'
      })
    }

    assessment.status = status
    await assessment.save()

    res.json({
      message: 'Assessment status updated successfully.',
      assessment
    })
  } catch (error) {
    console.error('Assessment status error:', error.message)

    res.status(500).json({
      message: 'Unable to update assessment status.'
    })
  }
})

module.exports = router
