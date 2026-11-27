
const express = require('express')
const jwt = require('jsonwebtoken')
const Staff = require('../models/Staff')
const { protect, authorize } = require('../middleware/authMiddleware')

const router = express.Router()

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/'
}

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

// STAFF LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.'
      })
    }

    const staff = await Staff.findOne({
      email: email.toLowerCase().trim()
    }).select('+password')

    if (!staff || !staff.isActive) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      })
    }

    const passwordMatch = await staff.comparePassword(password)

    if (!passwordMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      })
    }

    const token = jwt.sign(
      {
        staffId: staff._id,
        purpose: 'staff-authentication'
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )

    staff.lastLogin = new Date()
    await staff.save()

    res.cookie('masibambane_staff', token, {
      ...cookieOptions,
      maxAge: 8 * 60 * 60 * 1000
    })

    return res.json({
      message: 'Login successful.',
      staff: {
        id: staff._id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        email: staff.email,
        role: staff.role
      }
    })
  } catch (error) {
    console.error('Staff login error:', error)

    return res.status(500).json({
      message: 'Unable to log in. Please try again.'
    })
  }
})

// GET CURRENT STAFF ACCOUNT
router.get('/me', protect, (req, res) => {
  return res.json({
    staff: {
      id: req.staff._id,
      firstName: req.staff.firstName,
      lastName: req.staff.lastName,
      email: req.staff.email,
      role: req.staff.role,
      grades: req.staff.grades || []
    }
  })
})

// GET ACTIVE TEACHERS
// Available to Super Admin, Principal and Admin
router.get(
  '/teachers',
  protect,
  authorize('super_admin', 'principal', 'admin'),
  async (req, res) => {
    try {
      const teachers = await Staff.find({
        role: 'teacher',
        isActive: true
      })
        .select('firstName lastName email grades')
        .sort({ firstName: 1, lastName: 1 })

      return res.json({
        count: teachers.length,
        teachers
      })
    } catch (error) {
      console.error('Fetch teachers error:', error)

      return res.status(500).json({
        message: 'Unable to retrieve active teachers.'
      })
    }
  }
)

// STAFF LOGOUT
router.post('/logout', (req, res) => {
  res.clearCookie('masibambane_staff', cookieOptions)

  return res.json({
    message: 'Logged out successfully.'
  })
})

// CREATE STAFF ACCOUNT (SUPER ADMIN ONLY)
router.post('/create', protect, authorize('super_admin'), async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      role,
      phone
    } = req.body

    if (!firstName || !lastName || !email || !password || !role) {
      return res.status(400).json({
        message: 'Please provide all required staff details.'
      })
    }

    if (password.length < 12) {
      return res.status(400).json({
        message: 'Password must contain at least 12 characters.'
      })
    }

    const allowedRoles = ['principal', 'admin', 'teacher']

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: 'Invalid staff role.'
      })
    }

    const existingStaff = await Staff.findOne({
      email: email.toLowerCase().trim()
    })

    if (existingStaff) {
      return res.status(409).json({
        message: 'A staff account with this email already exists.'
      })
    }

    const staff = await Staff.create({
      firstName,
      lastName,
      email,
      password,
      role,
      phone
    })

    return res.status(201).json({
      message: 'Staff account created successfully.',
      staff: {
        id: staff._id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        email: staff.email,
        role: staff.role,
        grades: staff.grades || []
      }
    })
  } catch (error) {
    console.error('Staff creation error:', error)

    return res.status(500).json({
      message: 'Unable to create staff account.'
    })
  }
})

// GET ALL STAFF (SUPER ADMIN ONLY)
router.get('/all', protect, authorize('super_admin'), async (req, res) => {
  try {
    const staff = await Staff.find()
      .select('-password')
      .sort({ createdAt: -1 })

    return res.json({
      count: staff.length,
      staff
    })
  } catch (error) {
    console.error('Fetch staff error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve staff accounts.'
    })
  }
})

// UPDATE TEACHER GRADE ASSIGNMENTS (SUPER ADMIN ONLY)
router.patch('/:id/grades', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { grades } = req.body

    if (!Array.isArray(grades)) {
      return res.status(400).json({
        message: 'Please provide grades as an array.'
      })
    }

    const uniqueGrades = [...new Set(grades)]

    const invalidGrades = uniqueGrades.filter(
      grade => !allowedGrades.includes(grade)
    )

    if (invalidGrades.length > 0) {
      return res.status(400).json({
        message: 'One or more selected grades are invalid.'
      })
    }

    const staff = await Staff.findById(req.params.id)

    if (!staff) {
      return res.status(404).json({
        message: 'Staff account not found.'
      })
    }

    if (staff.role !== 'teacher') {
      return res.status(400).json({
        message: 'Grade assignments can only be given to teachers.'
      })
    }

    staff.grades = uniqueGrades
    await staff.save()

    return res.json({
      message: 'Teacher grade assignments updated successfully.',
      staff: {
        id: staff._id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        email: staff.email,
        grades: staff.grades
      }
    })
  } catch (error) {
    console.error('Teacher grade assignment error:', error)

    return res.status(500).json({
      message: 'Unable to update teacher grade assignments.'
    })
  }
})

// ACTIVATE / DEACTIVATE STAFF (SUPER ADMIN ONLY)
router.patch('/:id/status', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { isActive } = req.body

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        message: 'Please provide a valid account status.'
      })
    }

    const staff = await Staff.findById(req.params.id)

    if (!staff) {
      return res.status(404).json({
        message: 'Staff account not found.'
      })
    }

    if (staff.role === 'super_admin') {
      return res.status(403).json({
        message: 'Super Admin accounts cannot be changed here.'
      })
    }

    staff.isActive = isActive
    await staff.save()

    return res.json({
      message: `Staff account ${isActive ? 'activated' : 'deactivated'} successfully.`,
      staff: {
        id: staff._id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        email: staff.email,
        role: staff.role,
        isActive: staff.isActive
      }
    })
  } catch (error) {
    console.error('Staff status update error:', error)

    return res.status(500).json({
      message: 'Unable to update staff account.'
    })
  }
})

module.exports = router
