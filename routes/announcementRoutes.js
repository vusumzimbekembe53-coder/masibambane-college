
const express = require('express')
const mongoose = require('mongoose')
const router = express.Router()

const Announcement = require('../models/Announcement')
const Staff = require('../models/Staff')
const { protect, authorize } = require('../middleware/authMiddleware')

const {
  sendTeacherAnnouncementNotification
} = require('../services/sendParentNotification')

const managementAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

const teacherAccess = [
  protect,
  authorize('teacher')
]

const validCategories = [
  'General',
  'Academic',
  'Events',
  'Urgent'
]

const validAudiences = [
  'Everyone',
  'Teachers',
  'Parents'
]

const validStatuses = [
  'Draft',
  'Published'
]

// ================================
// TEACHER EMAIL NOTIFICATIONS
// ================================

const notifyTeachers = async announcement => {
  try {
    if (typeof sendTeacherAnnouncementNotification !== 'function') {
      console.warn('Teacher announcement email service is not configured yet.')
      return
    }

    const teachers = await Staff.find({
      role: 'teacher',
      isActive: true
    }).select('firstName lastName email')

    if (!teachers.length) return

    await sendTeacherAnnouncementNotification({
      teachers,
      announcement
    })
  } catch (error) {
    console.error('Teacher announcement notification error:', error.message)
  }
}

const isCurrentlyPublished = announcement => {
  const now = new Date()

  return (
    announcement.status === 'Published' &&
    ['Everyone', 'Teachers'].includes(announcement.audience) &&
    announcement.publishDate <= now &&
    (!announcement.expiryDate || announcement.expiryDate >= now)
  )
}

// ================================
// PUBLIC ANNOUNCEMENTS
// ================================

router.get('/public', async (req, res) => {
  try {
    const now = new Date()

    const announcements = await Announcement.find({
      status: 'Published',
      audience: 'Everyone',
      publishDate: { $lte: now },
      $or: [
        { expiryDate: null },
        { expiryDate: { $gte: now } }
      ]
    })
      .select('title content category publishDate expiryDate createdAt')
      .sort({ publishDate: -1 })
      .lean()

    return res.status(200).json({ announcements })
  } catch (error) {
    console.error('Get public announcements error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve announcements.'
    })
  }
})

// ================================
// TEACHER ANNOUNCEMENTS
// ================================

router.get('/teacher', teacherAccess, async (req, res) => {
  try {
    const now = new Date()

    const announcements = await Announcement.find({
      status: 'Published',
      audience: { $in: ['Everyone', 'Teachers'] },
      publishDate: { $lte: now },
      $or: [
        { expiryDate: null },
        { expiryDate: { $gte: now } }
      ]
    })
      .select('title content category audience publishDate expiryDate createdAt')
      .sort({ publishDate: -1 })
      .lean()

    return res.status(200).json({ announcements })
  } catch (error) {
    console.error('Get teacher announcements error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve teacher announcements.'
    })
  }
})

// ================================
// MANAGEMENT ANNOUNCEMENTS
// ================================

// Get all announcements
router.get('/', managementAccess, async (req, res) => {
  try {
    const announcements = await Announcement.find()
      .populate('createdBy', 'firstName lastName email')
      .sort({ createdAt: -1 })

    return res.status(200).json({ announcements })
  } catch (error) {
    console.error('Get announcements error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve announcements.'
    })
  }
})

// Create announcement
router.post('/', managementAccess, async (req, res) => {
  try {
    const {
      title,
      content,
      category,
      audience,
      status,
      publishDate,
      expiryDate
    } = req.body

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        message: 'Announcement title and content are required.'
      })
    }

    if (category && !validCategories.includes(category)) {
      return res.status(400).json({
        message: 'Invalid announcement category.'
      })
    }

    if (audience && !validAudiences.includes(audience)) {
      return res.status(400).json({
        message: 'Invalid announcement audience.'
      })
    }

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid announcement status.'
      })
    }

    const finalPublishDate = publishDate
      ? new Date(publishDate)
      : new Date()

    const finalExpiryDate = expiryDate
      ? new Date(expiryDate)
      : null

    if (Number.isNaN(finalPublishDate.getTime())) {
      return res.status(400).json({
        message: 'Invalid publish date.'
      })
    }

    if (
      finalExpiryDate &&
      (
        Number.isNaN(finalExpiryDate.getTime()) ||
        finalExpiryDate <= finalPublishDate
      )
    ) {
      return res.status(400).json({
        message: 'Expiry date must be later than the publish date.'
      })
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      content: content.trim(),
      category: category || 'General',
      audience: audience || 'Everyone',
      status: status || 'Draft',
      publishDate: finalPublishDate,
      expiryDate: finalExpiryDate,
      createdBy: req.staff._id
    })

    if (isCurrentlyPublished(announcement)) {
      await notifyTeachers(announcement)
    }

    return res.status(201).json({
      message: 'Announcement created successfully.',
      announcement
    })
  } catch (error) {
    console.error('Create announcement error:', error.message)

    return res.status(500).json({
      message: 'Unable to create announcement.'
    })
  }
})

// Update announcement
router.patch('/:id', managementAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid announcement ID.'
      })
    }

    const allowedFields = [
      'title',
      'content',
      'category',
      'audience',
      'status',
      'publishDate',
      'expiryDate'
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (updates.title !== undefined) {
      if (typeof updates.title !== 'string' || !updates.title.trim()) {
        return res.status(400).json({
          message: 'Announcement title cannot be empty.'
        })
      }

      updates.title = updates.title.trim()
    }

    if (updates.content !== undefined) {
      if (typeof updates.content !== 'string' || !updates.content.trim()) {
        return res.status(400).json({
          message: 'Announcement content cannot be empty.'
        })
      }

      updates.content = updates.content.trim()
    }

    if (
      updates.category !== undefined &&
      !validCategories.includes(updates.category)
    ) {
      return res.status(400).json({
        message: 'Invalid announcement category.'
      })
    }

    if (
      updates.audience !== undefined &&
      !validAudiences.includes(updates.audience)
    ) {
      return res.status(400).json({
        message: 'Invalid announcement audience.'
      })
    }

    if (
      updates.status !== undefined &&
      !validStatuses.includes(updates.status)
    ) {
      return res.status(400).json({
        message: 'Invalid announcement status.'
      })
    }

    if (updates.publishDate !== undefined) {
      updates.publishDate = new Date(updates.publishDate)

      if (Number.isNaN(updates.publishDate.getTime())) {
        return res.status(400).json({
          message: 'Invalid publish date.'
        })
      }
    }

    if (updates.expiryDate !== undefined) {
      updates.expiryDate = updates.expiryDate
        ? new Date(updates.expiryDate)
        : null

      if (
        updates.expiryDate &&
        Number.isNaN(updates.expiryDate.getTime())
      ) {
        return res.status(400).json({
          message: 'Invalid expiry date.'
        })
      }
    }

    const existing = await Announcement.findById(req.params.id)

    if (!existing) {
      return res.status(404).json({
        message: 'Announcement not found.'
      })
    }

    const wasPublished = isCurrentlyPublished(existing)

    const finalPublishDate =
      updates.publishDate || existing.publishDate

    const finalExpiryDate =
      updates.expiryDate !== undefined
        ? updates.expiryDate
        : existing.expiryDate

    if (
      finalExpiryDate &&
      finalExpiryDate <= finalPublishDate
    ) {
      return res.status(400).json({
        message: 'Expiry date must be later than the publish date.'
      })
    }

    const changedFields = Object.keys(updates).filter(field => {
      const oldValue = existing[field]
      const newValue = updates[field]

      if (oldValue instanceof Date || newValue instanceof Date) {
        return new Date(oldValue || 0).getTime() !==
          new Date(newValue || 0).getTime()
      }

      return String(oldValue ?? '') !== String(newValue ?? '')
    })

    Object.assign(existing, updates)

    const announcement = await existing.save()

    const isPublishedNow = isCurrentlyPublished(announcement)

    if (
      isPublishedNow &&
      (!wasPublished || changedFields.length > 0)
    ) {
      await notifyTeachers(announcement)
    }

    return res.status(200).json({
      message: 'Announcement updated successfully.',
      announcement
    })
  } catch (error) {
    console.error('Update announcement error:', error.message)

    return res.status(500).json({
      message: 'Unable to update announcement.'
    })
  }
})

// Delete announcement
router.delete('/:id', managementAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid announcement ID.'
      })
    }

    const announcement = await Announcement.findByIdAndDelete(
      req.params.id
    )

    if (!announcement) {
      return res.status(404).json({
        message: 'Announcement not found.'
      })
    }

    return res.status(200).json({
      message: 'Announcement deleted successfully.'
    })
  } catch (error) {
    console.error('Delete announcement error:', error.message)

    return res.status(500).json({
      message: 'Unable to delete announcement.'
    })
  }
})

module.exports = router
