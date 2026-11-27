
const express = require('express')
const fs = require('fs/promises')
const path = require('path')
const multer = require('multer')
const mongoose = require('mongoose')

const router = express.Router()

const SchoolDocument = require('../models/SchoolDocument')
const Staff = require('../models/Staff')

const { schoolDocumentUpload } = require('../middleware/upload')
const {
  validateSchoolDocumentFiles
} = require('../middleware/validateFiles')

const {
  protect,
  authorize
} = require('../middleware/authMiddleware')

const {
  sendTeacherSchoolDocumentNotification
} = require('../services/sendParentNotification')

const adminAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

const teacherAccess = [
  protect,
  authorize('teacher')
]

const staffDocumentAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin', 'teacher')
]

const uploadDirectory = path.resolve(
  __dirname,
  '../private_uploads'
)

const allowedCategories = [
  'Timetable',
  'Lesson Plans',
  'Learning Resources',
  'Policies',
  'Notices',
  'Other'
]

const allowedGrades = [
  'Grade R',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12'
]

const allowedTerms = [
  'Term 1',
  'Term 2',
  'Term 3',
  'Term 4',
  ''
]

const cleanUploadedFile = async file => {
  if (file?.path) {
    await fs.unlink(file.path).catch(() => {})
  }
}

const getSafeFilePath = storagePath => {
  const resolvedPath = path.resolve(storagePath)

  const relativePath = path.relative(
    uploadDirectory,
    resolvedPath
  )

  if (
    !relativePath ||
    relativePath.startsWith('..') ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error('Invalid document storage path.')
  }

  return resolvedPath
}

// Check whether a teacher is allowed to access a document
const canTeacherAccessDocument = (document, teacher) => {
  if (
    !document ||
    document.status !== 'Active' ||
    teacher.role !== 'teacher'
  ) {
    return false
  }

  const assignmentType = document.assignmentType

  // Timetables are private to one exact teacher.
  if (document.category === 'Timetable') {
    return (
      assignmentType === 'Individual' &&
      document.assignedTeacher?.toString() === teacher._id.toString()
    )
  }

  // Lesson plans are shared with teachers assigned to that grade.
  if (document.category === 'Lesson Plans') {
    return (
      assignmentType === 'Grade' &&
      Array.isArray(teacher.grades) &&
      teacher.grades.includes(document.assignedGrade)
    )
  }

  // Individual documents are only available to their assigned teacher.
  if (assignmentType === 'Individual') {
    return (
      document.assignedTeacher?.toString() === teacher._id.toString()
    )
  }

  // Grade documents are available to teachers assigned to that grade.
  if (assignmentType === 'Grade') {
    return (
      Array.isArray(teacher.grades) &&
      teacher.grades.includes(document.assignedGrade)
    )
  }

  // Shared documents are available to all teachers.
  // This also keeps older shared documents working.
  if (
    assignmentType === 'All Teachers' ||
    !assignmentType
  ) {
    return !['Timetable', 'Lesson Plans'].includes(document.category)
  }

  return false
}

// Validate the document assignment before saving.
const validateDocumentAssignment = async ({
  category,
  assignmentType,
  assignedTeacher,
  assignedGrade,
  term,
  academicYear
}) => {
  if (!allowedCategories.includes(category)) {
    return 'Please select a valid document category.'
  }

  if (!['Individual', 'Grade', 'All Teachers'].includes(assignmentType)) {
    return 'Please select a valid assignment type.'
  }

  if (category === 'Timetable') {
    if (assignmentType !== 'Individual') {
      return 'Timetables must be assigned to one specific teacher.'
    }

    if (!assignedTeacher || !mongoose.Types.ObjectId.isValid(assignedTeacher)) {
      return 'Please select a valid teacher for this timetable.'
    }

    const teacher = await Staff.findOne({
      _id: assignedTeacher,
      role: 'teacher',
      isActive: true
    })

    if (!teacher) {
      return 'The selected teacher does not exist or is inactive.'
    }
  }

  if (category === 'Lesson Plans') {
    if (assignmentType !== 'Grade') {
      return 'Lesson plans must be assigned to a grade.'
    }

    if (!allowedGrades.includes(assignedGrade)) {
      return 'Please select a valid grade for the lesson plan.'
    }
  }

  if (
    !['Timetable', 'Lesson Plans'].includes(category) &&
    assignmentType !== 'All Teachers'
  ) {
    return 'This document category must be shared with all teachers.'
  }

  if (term !== undefined && !allowedTerms.includes(term)) {
    return 'Please select a valid school term.'
  }

  if (
    academicYear !== undefined &&
    academicYear !== null &&
    academicYear !== '' &&
    (
      !Number.isInteger(Number(academicYear)) ||
      Number(academicYear) < 2020 ||
      Number(academicYear) > 2100
    )
  ) {
    return 'Please enter a valid academic year.'
  }

  return null
}

// Notify only teachers who should receive the document.
const notifyTeachers = async (document, action) => {
  try {
    let teacherFilter = {
      role: 'teacher',
      isActive: true
    }

    if (document.assignmentType === 'Individual') {
      teacherFilter._id = document.assignedTeacher
    } else if (document.assignmentType === 'Grade') {
      teacherFilter.grades = document.assignedGrade
    }

    const teachers = await Staff.find(teacherFilter)
      .select('firstName lastName email')

    if (teachers.length === 0) return

    await sendTeacherSchoolDocumentNotification({
      teachers,
      document,
      action
    })
  } catch (error) {
    console.error(
      'School document notification error:',
      error.message
    )
  }
}

const handleUploadError = (error, res) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'The document cannot exceed 10MB.'
      })
    }

    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        message: 'Please upload one document using the document field.'
      })
    }

    return res.status(400).json({
      message: 'There was a problem uploading the document.'
    })
  }

  if (error.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      message: 'This document format is not allowed.'
    })
  }

  console.error('School document upload error:', error.message)

  return res.status(500).json({
    message: 'Unable to process the document upload.'
  })
}

// ADMIN: Get all school documents
router.get('/', ...adminAccess, async (req, res) => {
  try {
    const documents = await SchoolDocument.find()
      .populate('uploadedBy', 'firstName lastName email')
      .populate('updatedBy', 'firstName lastName email')
      .populate('assignedTeacher', 'firstName lastName email')
      .sort({ createdAt: -1 })

    return res.json(documents)
  } catch (error) {
    console.error('Get school documents error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve school documents.'
    })
  }
})

// TEACHER: Get only documents assigned to that teacher
router.get('/teacher', ...teacherAccess, async (req, res) => {
  try {
    const teacher = await Staff.findById(req.staff._id)
      .select('grades role isActive')

    if (!teacher || !teacher.isActive) {
      return res.status(403).json({
        message: 'Your teacher account is not active.'
      })
    }

    const grades = Array.isArray(teacher.grades)
      ? teacher.grades
      : []

    const documents = await SchoolDocument.find({
      status: 'Active',
      $or: [
        // Individual teacher documents
        {
          assignmentType: 'Individual',
          assignedTeacher: teacher._id
        },

        // Documents shared with a teacher's assigned grades
        ...(grades.length > 0
          ? [{
              assignmentType: 'Grade',
              assignedGrade: { $in: grades }
            }]
          : []),

        // Shared documents, including older documents
        {
          category: {
            $nin: ['Timetable', 'Lesson Plans']
          },
          $or: [
            { assignmentType: 'All Teachers' },
            { assignmentType: { $exists: false } }
          ]
        }
      ]
    })
      .select('-storagePath -fileName')
      .populate('uploadedBy', 'firstName lastName')
      .sort({ category: 1, createdAt: -1 })

    // Final access check for every returned document.
    const accessibleDocuments = documents.filter(document =>
      canTeacherAccessDocument(document, teacher)
    )

    return res.json(accessibleDocuments)
  } catch (error) {
    console.error('Teacher documents error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve school documents.'
    })
  }
})

// ADMIN: Upload a school document
router.post(
  '/',
  ...adminAccess,
  (req, res, next) => {
    schoolDocumentUpload.single('document')(req, res, error => {
      if (error) {
        return handleUploadError(error, res)
      }

      next()
    })
  },
  validateSchoolDocumentFiles,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'Please select a document to upload.'
        })
      }

      const {
        title,
        description,
        category,
        assignmentType,
        assignedTeacher,
        assignedGrade,
        subject,
        term,
        academicYear
      } = req.body

      if (!title?.trim()) {
        await cleanUploadedFile(req.file)

        return res.status(400).json({
          message: 'Document title is required.'
        })
      }

      const assignmentError = await validateDocumentAssignment({
        category,
        assignmentType,
        assignedTeacher,
        assignedGrade,
        term,
        academicYear
      })

      if (assignmentError) {
        await cleanUploadedFile(req.file)

        return res.status(400).json({
          message: assignmentError
        })
      }

      const document = await SchoolDocument.create({
        title: title.trim(),
        description: description?.trim() || '',
        category,
        assignmentType,
        assignedTeacher:
          assignmentType === 'Individual' ? assignedTeacher : null,
        assignedGrade:
          assignmentType === 'Grade' ? assignedGrade : null,
        subject: subject?.trim() || '',
        term: term || '',
        academicYear: academicYear ? Number(academicYear) : null,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        storagePath: req.file.path,
        uploadedBy: req.staff._id
      })

      await notifyTeachers(document, 'uploaded')

      return res.status(201).json({
        message: 'School document uploaded successfully.',
        document
      })
    } catch (error) {
      await cleanUploadedFile(req.file)

      console.error('Upload school document error:', error.message)

      return res.status(500).json({
        message: 'Unable to upload the school document.'
      })
    }
  }
)

// ADMIN: Update document details or replace its file
router.patch(
  '/:id',
  ...adminAccess,
  (req, res, next) => {
    schoolDocumentUpload.single('document')(req, res, error => {
      if (error) {
        return handleUploadError(error, res)
      }

      next()
    })
  },
  validateSchoolDocumentFiles,
  async (req, res) => {
    try {
      const document = await SchoolDocument.findById(req.params.id)

      if (!document) {
        await cleanUploadedFile(req.file)

        return res.status(404).json({
          message: 'School document not found.'
        })
      }

      const {
        title,
        description,
        category,
        assignmentType,
        assignedTeacher,
        assignedGrade,
        subject,
        term,
        academicYear,
        status
      } = req.body

      const nextCategory = category ?? document.category
      const nextAssignmentType =
        assignmentType ?? document.assignmentType ?? 'All Teachers'

      const nextAssignedTeacher =
        assignedTeacher !== undefined
          ? assignedTeacher
          : document.assignedTeacher?.toString() || ''

      const nextAssignedGrade =
        assignedGrade !== undefined
          ? assignedGrade
          : document.assignedGrade || ''

      const nextTerm = term !== undefined
        ? term
        : document.term || ''

      const nextAcademicYear = academicYear !== undefined
        ? academicYear
        : document.academicYear

      if (title !== undefined && !title.trim()) {
        await cleanUploadedFile(req.file)

        return res.status(400).json({
          message: 'Document title cannot be empty.'
        })
      }

      const assignmentError = await validateDocumentAssignment({
        category: nextCategory,
        assignmentType: nextAssignmentType,
        assignedTeacher: nextAssignedTeacher,
        assignedGrade: nextAssignedGrade,
        term: nextTerm,
        academicYear: nextAcademicYear
      })

      if (assignmentError) {
        await cleanUploadedFile(req.file)

        return res.status(400).json({
          message: assignmentError
        })
      }

      if (
        status !== undefined &&
        !['Active', 'Archived'].includes(status)
      ) {
        await cleanUploadedFile(req.file)

        return res.status(400).json({
          message: 'Please select a valid document status.'
        })
      }

      if (title !== undefined) {
        document.title = title.trim()
      }

      if (description !== undefined) {
        document.description = description.trim()
      }

      document.category = nextCategory
      document.assignmentType = nextAssignmentType

      document.assignedTeacher =
        nextAssignmentType === 'Individual'
          ? nextAssignedTeacher
          : null

      document.assignedGrade =
        nextAssignmentType === 'Grade'
          ? nextAssignedGrade
          : null

      if (subject !== undefined) {
        document.subject = subject.trim()
      }

      document.term = nextTerm
      document.academicYear = nextAcademicYear
        ? Number(nextAcademicYear)
        : null

      if (status !== undefined) {
        document.status = status
      }

      const oldStoragePath = document.storagePath
      const hadNewFile = Boolean(req.file)

      if (req.file) {
        document.fileName = req.file.filename
        document.originalName = req.file.originalname
        document.mimeType = req.file.mimetype
        document.fileSize = req.file.size
        document.storagePath = req.file.path
      }

      document.updatedBy = req.staff._id

      await document.save()

      if (hadNewFile && oldStoragePath) {
        try {
          await fs.unlink(getSafeFilePath(oldStoragePath))
        } catch (error) {
          console.error(
            'Old document cleanup error:',
            error.message
          )
        }
      }

      if (document.status === 'Active') {
        await notifyTeachers(document, 'updated')
      }

      return res.json({
        message: 'School document updated successfully.',
        document
      })
    } catch (error) {
      await cleanUploadedFile(req.file)

      console.error('Update school document error:', error.message)

      return res.status(500).json({
        message: 'Unable to update the school document.'
      })
    }
  }
)

// ADMIN: Delete a school document
router.delete('/:id', ...adminAccess, async (req, res) => {
  try {
    const document = await SchoolDocument.findById(req.params.id)

    if (!document) {
      return res.status(404).json({
        message: 'School document not found.'
      })
    }

    const filePath = document.storagePath

    await document.deleteOne()

    if (filePath) {
      try {
        await fs.unlink(getSafeFilePath(filePath))
      } catch (error) {
        console.error(
          'School document file cleanup error:',
          error.message
        )
      }
    }

    return res.json({
      message: 'School document deleted successfully.'
    })
  } catch (error) {
    console.error('Delete school document error:', error.message)

    return res.status(500).json({
      message: 'Unable to delete the school document.'
    })
  }
})

// STAFF: Securely view or download a document
router.get(
  '/:id/file',
  ...staffDocumentAccess,
  async (req, res) => {
    try {
      const document = await SchoolDocument.findById(req.params.id)

      if (!document) {
        return res.status(404).json({
          message: 'School document not found.'
        })
      }

      // Teachers must pass the same assignment check as the list endpoint.
      if (
        req.staff.role === 'teacher' &&
        !canTeacherAccessDocument(document, req.staff)
      ) {
        return res.status(404).json({
          message: 'School document not found.'
        })
      }

      const filePath = getSafeFilePath(document.storagePath)

      await fs.access(filePath)

      const inlineTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png'
      ]

      const disposition =
        req.query.download === 'true' ||
        !inlineTypes.includes(document.mimeType)
          ? 'attachment'
          : 'inline'

      res.setHeader('Content-Type', document.mimeType)

      res.setHeader(
        'Content-Disposition',
        `${disposition}; filename="${encodeURIComponent(document.originalName)}"`
      )

      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'private, no-store')

      return res.sendFile(filePath)
    } catch (error) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({
          message: 'The document file could not be found.'
        })
      }

      console.error('View school document error:', error.message)

      return res.status(500).json({
        message: 'Unable to open the school document.'
      })
    }
  }
)

module.exports = router
