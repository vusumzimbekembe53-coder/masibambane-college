
const express = require('express')
const mongoose = require('mongoose')

const router = express.Router()

const TeacherAssignment = require('../models/TeacherAssignment')
const Staff = require('../models/Staff')

const {
  protect,
  authorize
} = require('../middleware/authMiddleware')

const authenticatedAccess = [
  protect,
  authorize('teacher', 'admin', 'principal', 'super_admin')
]

const adminAccess = [
  protect,
  authorize('admin', 'principal', 'super_admin')
]

const validGrades = [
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

const validateAssignment = async ({
  teacherId,
  grade,
  className,
  subject,
  academicYear
}) => {
  if (!mongoose.Types.ObjectId.isValid(teacherId)) {
    return 'Please select a valid teacher.'
  }

  const teacher = await Staff.findOne({
    _id: teacherId,
    role: 'teacher',
    isActive: true
  })

  if (!teacher) {
    return 'The selected teacher does not exist or is inactive.'
  }

  if (!validGrades.includes(grade)) {
    return 'Please select a valid grade.'
  }

  if (!className || !String(className).trim()) {
    return 'Class name is required.'
  }

  if (!subject || !String(subject).trim()) {
    return 'Subject is required.'
  }

  if (!academicYear || !String(academicYear).trim()) {
    return 'Academic year is required.'
  }

  return null
}

// GET assignments
// Administrators can view all assignments.
// Teachers can only view their own assignments.
router.get('/', authenticatedAccess, async (req, res) => {
  try {
    const filters = {}

    if (req.staff.role === 'teacher') {
      filters.teacher = req.staff._id
    } else if (req.query.teacher) {
      filters.teacher = req.query.teacher
    }

    if (req.query.grade) {
      filters.grade = req.query.grade
    }

    if (req.query.className) {
      filters.className = req.query.className
    }

    if (req.query.subject) {
      filters.subject = req.query.subject
    }

    if (req.query.academicYear) {
      filters.academicYear = req.query.academicYear
    }

    if (req.query.status === 'active') {
      filters.isActive = true
    } else if (req.query.status === 'inactive') {
      filters.isActive = false
    }

    const assignments = await TeacherAssignment.find(filters)
      .populate('teacher', 'firstName lastName email')
      .populate('assignedBy', 'firstName lastName')
      .sort({
        grade: 1,
        className: 1,
        subject: 1
      })

    res.json({
      count: assignments.length,
      assignments
    })
  } catch (error) {
    console.error('Fetch teacher assignments error:', error)

    res.status(500).json({
      message: 'Failed to retrieve teacher assignments.'
    })
  }
})

// GET one assignment
router.get('/:id', authenticatedAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid assignment ID.'
      })
    }

    const assignment = await TeacherAssignment.findById(req.params.id)
      .populate('teacher', 'firstName lastName email')
      .populate('assignedBy', 'firstName lastName')

    if (!assignment) {
      return res.status(404).json({
        message: 'Teacher assignment not found.'
      })
    }

    if (
      req.staff.role === 'teacher' &&
      assignment.teacher._id.toString() !== req.staff._id.toString()
    ) {
      return res.status(403).json({
        message: 'You are not allowed to view this assignment.'
      })
    }

    res.json(assignment)
  } catch (error) {
    console.error('Fetch teacher assignment error:', error)

    res.status(500).json({
      message: 'Failed to retrieve teacher assignment.'
    })
  }
})

// CREATE assignment
router.post('/', adminAccess, async (req, res) => {
  try {
    const {
      teacher,
      grade,
      className,
      subject,
      academicYear
    } = req.body

    const validationError = await validateAssignment({
      teacherId: teacher,
      grade,
      className,
      subject,
      academicYear
    })

    if (validationError) {
      return res.status(400).json({
        message: validationError
      })
    }

    const assignment = await TeacherAssignment.create({
      teacher,
      grade,
      className: String(className).trim(),
      subject: String(subject).trim(),
      academicYear: String(academicYear).trim(),
      assignedBy: req.staff._id
    })

    const populatedAssignment = await TeacherAssignment.findById(
      assignment._id
    )
      .populate('teacher', 'firstName lastName email')
      .populate('assignedBy', 'firstName lastName')

    res.status(201).json({
      message: 'Teacher assignment created successfully.',
      assignment: populatedAssignment
    })
  } catch (error) {
    console.error('Create teacher assignment error:', error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This teacher is already assigned to this class and subject for that academic year.'
      })
    }

    res.status(500).json({
      message: 'Failed to create teacher assignment.'
    })
  }
})

// UPDATE assignment
router.patch('/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid assignment ID.'
      })
    }

    const assignment = await TeacherAssignment.findById(req.params.id)

    if (!assignment) {
      return res.status(404).json({
        message: 'Teacher assignment not found.'
      })
    }

    const updatedTeacher = req.body.teacher || assignment.teacher
    const updatedGrade = req.body.grade || assignment.grade
    const updatedClassName = req.body.className || assignment.className
    const updatedSubject = req.body.subject || assignment.subject
    const updatedAcademicYear =
      req.body.academicYear || assignment.academicYear

    const validationError = await validateAssignment({
      teacherId: updatedTeacher,
      grade: updatedGrade,
      className: updatedClassName,
      subject: updatedSubject,
      academicYear: updatedAcademicYear
    })

    if (validationError) {
      return res.status(400).json({
        message: validationError
      })
    }

    if (req.body.teacher !== undefined) {
      assignment.teacher = req.body.teacher
    }

    if (req.body.grade !== undefined) {
      assignment.grade = req.body.grade
    }

    if (req.body.className !== undefined) {
      assignment.className = String(req.body.className).trim()
    }

    if (req.body.subject !== undefined) {
      assignment.subject = String(req.body.subject).trim()
    }

    if (req.body.academicYear !== undefined) {
      assignment.academicYear = String(req.body.academicYear).trim()
    }

    if (req.body.isActive !== undefined) {
      assignment.isActive = Boolean(req.body.isActive)
    }

    await assignment.save()

    const updatedAssignment = await TeacherAssignment.findById(
      assignment._id
    )
      .populate('teacher', 'firstName lastName email')
      .populate('assignedBy', 'firstName lastName')

    res.json({
      message: 'Teacher assignment updated successfully.',
      assignment: updatedAssignment
    })
  } catch (error) {
    console.error('Update teacher assignment error:', error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This teacher is already assigned to this class and subject for that academic year.'
      })
    }

    res.status(500).json({
      message: 'Failed to update teacher assignment.'
    })
  }
})

// DEACTIVATE assignment
router.patch('/:id/deactivate', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid assignment ID.'
      })
    }

    const assignment = await TeacherAssignment.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    )
      .populate('teacher', 'firstName lastName email')

    if (!assignment) {
      return res.status(404).json({
        message: 'Teacher assignment not found.'
      })
    }

    res.json({
      message: 'Teacher assignment deactivated successfully.',
      assignment
    })
  } catch (error) {
    console.error('Deactivate teacher assignment error:', error)

    res.status(500).json({
      message: 'Failed to deactivate teacher assignment.'
    })
  }
})

module.exports = router
