
const express = require('express')
const mongoose = require('mongoose')

const Assessment = require('../models/Assessment')
const Learner = require('../models/Learner')
const LearnerMark = require('../models/LearnerMark')
const TeacherAssignment = require('../models/TeacherAssignment')

const { protect, authorize } = require('../middleware/authMiddleware')

const router = express.Router()

const allowedAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin', 'teacher')
]

const adminRoles = ['super_admin', 'principal', 'admin']

// Check whether a teacher is assigned to this assessment
const checkAssessmentAccess = async (req, assessment) => {
  if (adminRoles.includes(req.staff.role)) {
    return true
  }

  const assignment = await TeacherAssignment.findOne({
    teacher: req.staff._id,
    grade: assessment.grade,
    className: assessment.className,
    subject: assessment.subject,
    academicYear: String(assessment.academicYear),
    isActive: true
  })

  return Boolean(assignment)
}

// GET class list and existing marks for an assessment
router.get('/:assessmentId/class-list', allowedAccess, async (req, res) => {
  try {
    const { assessmentId } = req.params

    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      return res.status(400).json({
        message: 'Invalid assessment ID.'
      })
    }

    const assessment = await Assessment.findById(assessmentId)

    if (!assessment) {
      return res.status(404).json({
        message: 'Assessment not found.'
      })
    }

    const hasAccess = await checkAssessmentAccess(req, assessment)

    if (!hasAccess) {
      return res.status(403).json({
        message: 'You are not assigned to this class and subject.'
      })
    }

    const learners = await Learner.find({
      grade: assessment.grade,
      className: assessment.className,
      status: 'Active'
    })
      .select('admissionNumber firstName lastName grade className')
      .sort({ lastName: 1, firstName: 1 })
      .lean()

    const marks = await LearnerMark.find({
      assessment: assessment._id
    }).lean()

    const marksMap = new Map(
      marks.map(item => [String(item.learner), item])
    )

    const classList = learners.map(learner => {
      const savedMark = marksMap.get(String(learner._id))

      return {
        ...learner,
        mark: savedMark ? savedMark.mark : null,
        comment: savedMark ? savedMark.comment : ''
      }
    })

    res.json({
      assessment,
      count: classList.length,
      learners: classList
    })
  } catch (error) {
    console.error('Get class marks error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve the class marks.'
    })
  }
})

// SAVE or update marks for an assessment
router.put('/:assessmentId/save', allowedAccess, async (req, res) => {
  try {
    const { assessmentId } = req.params
    const { marks } = req.body

    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      return res.status(400).json({
        message: 'Invalid assessment ID.'
      })
    }

    if (!Array.isArray(marks) || marks.length === 0) {
      return res.status(400).json({
        message: 'Please provide at least one learner mark to save.'
      })
    }

    const assessment = await Assessment.findById(assessmentId)

    if (!assessment) {
      return res.status(404).json({
        message: 'Assessment not found.'
      })
    }

    if (assessment.status !== 'Open') {
      return res.status(400).json({
        message: 'This assessment is closed. Marks can no longer be changed.'
      })
    }

    const hasAccess = await checkAssessmentAccess(req, assessment)

    if (!hasAccess) {
      return res.status(403).json({
        message: 'You are not assigned to this class and subject.'
      })
    }

    const seenLearners = new Set()
    const learnerIds = []

    for (const item of marks) {
      if (!mongoose.Types.ObjectId.isValid(item.learnerId)) {
        return res.status(400).json({
          message: 'One or more learner IDs are invalid.'
        })
      }

      const learnerId = String(item.learnerId)

      if (seenLearners.has(learnerId)) {
        return res.status(400).json({
          message: 'A learner appears more than once in this submission.'
        })
      }

      seenLearners.add(learnerId)
      learnerIds.push(learnerId)

      const mark = item.mark

      if (
        mark !== null &&
        mark !== '' &&
        (
          !Number.isFinite(Number(mark)) ||
          Number(mark) < 0 ||
          Number(mark) > assessment.maximumMark
        )
      ) {
        return res.status(400).json({
          message: `Marks must be between 0 and ${assessment.maximumMark}.`
        })
      }

      if (
        item.comment !== undefined &&
        typeof item.comment !== 'string'
      ) {
        return res.status(400).json({
          message: 'Learner comments must be text.'
        })
      }
    }

    const validLearners = await Learner.find({
      _id: { $in: learnerIds },
      grade: assessment.grade,
      className: assessment.className,
      status: 'Active'
    }).select('_id')

    if (validLearners.length !== learnerIds.length) {
      return res.status(400).json({
        message: 'Some learners do not belong to this active class.'
      })
    }

    const operations = marks.map(item => {
      const markValue =
        item.mark === null || item.mark === ''
          ? null
          : Number(item.mark)

      return {
        updateOne: {
          filter: {
            assessment: assessment._id,
            learner: item.learnerId
          },
          update: {
            $set: {
              mark: markValue,
              comment: item.comment?.trim() || '',
              lastUpdatedBy: req.staff._id
            },
            $setOnInsert: {
              capturedBy: req.staff._id
            }
          },
          upsert: true
        }
      }
    })

    await LearnerMark.bulkWrite(operations)

    res.json({
      message: 'Learner marks saved successfully.',
      savedCount: marks.length
    })
  } catch (error) {
    console.error('Save learner marks error:', error.message)

    res.status(500).json({
      message: 'Unable to save learner marks.'
    })
  }
})

module.exports = router
