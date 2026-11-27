
const express = require('express')
const mongoose = require('mongoose')
const multer = require('multer')
const XLSX = require('xlsx')

const Learner = require('../models/Learner')

const {
  protect,
  authorize
} = require('../middleware/authMiddleware')

const router = express.Router()

const adminAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

const allowedGrades = [
  'Grade R',
  'Grade 1', 'Grade 2', 'Grade 3',
  'Grade 4', 'Grade 5', 'Grade 6',
  'Grade 7', 'Grade 8', 'Grade 9',
  'Grade 10', 'Grade 11', 'Grade 12'
]

const allowedStatuses = [
  'Active',
  'Transferred',
  'Withdrawn'
]

const allowedGenders = ['Male', 'Female', 'Other']

const MAX_ROWS = 2500

// Keep uploaded files in memory. Do not save learner spreadsheets to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    const extension = file.originalname
      .split('.')
      .pop()
      .toLowerCase()

    if (!['xlsx', 'xls', 'csv'].includes(extension)) {
      return callback(
        new Error('Only Excel (.xlsx, .xls) and CSV files are allowed.')
      )
    }

    callback(null, true)
  }
})

// Convert spreadsheet headings into consistent field names.
const normalizeHeader = value =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const headerAliases = {
  admissionnumber: 'admissionNumber',
  admissionno: 'admissionNumber',
  admission: 'admissionNumber',
  learnernumber: 'admissionNumber',
  firstname: 'firstName',
  name: 'firstName',
  lastname: 'lastName',
  surname: 'lastName',
  familyname: 'lastName',
  dateofbirth: 'dateOfBirth',
  dob: 'dateOfBirth',
  birthdate: 'dateOfBirth',
  gender: 'gender',
  sex: 'gender',
  grade: 'grade',
  class: 'className',
  classname: 'className',
  parentguardian: 'guardianName',
  guardianname: 'guardianName',
  parentname: 'guardianName',
  relationship: 'relationship',
  guardianrelationship: 'relationship',
  parentphone: 'guardianPhone',
  guardianphone: 'guardianPhone',
  contactnumber: 'guardianPhone',
  phone: 'guardianPhone',
  parentemail: 'guardianEmail',
  guardianemail: 'guardianEmail',
  email: 'guardianEmail'
}

const parseDate = value => {
  if (!value) return null

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  // Excel numeric date
  if (typeof value === 'number') {
    const date = new Date(
      Date.UTC(1899, 11, 30) + value * 86400000
    )

    return Number.isNaN(date.getTime()) ? null : date
  }

  const text = String(value).trim()

  if (!text) return null

  // YYYY-MM-DD or ISO date-time
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/)

  if (isoMatch) {
    const [, year, month, day] = isoMatch
    const date = new Date(Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day)
    ))

    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) {
      return null
    }

    return date
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const localMatch = text.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/)

  if (localMatch) {
    const [, day, month, year] = localMatch

    const date = new Date(Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day)
    ))

    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) {
      return null
    }

    return date
  }

  return null
}

const cleanCell = value =>
  String(value ?? '').trim()

const validateLearner = learner => {
  const errors = []

  if (!learner.admissionNumber) {
    errors.push('Admission number is required')
  }

  if (!learner.firstName) {
    errors.push('First name is required')
  }

  if (!learner.lastName) {
    errors.push('Last name is required')
  }

  if (!learner.dateOfBirth) {
    errors.push('Valid date of birth is required')
  } else if (learner.dateOfBirth > new Date()) {
    errors.push('Date of birth cannot be in the future')
  }

  if (!allowedGenders.includes(learner.gender)) {
    errors.push('Gender must be Male, Female or Other')
  }

  if (!allowedGrades.includes(learner.grade)) {
    errors.push('Invalid grade')
  }

  if (!learner.className) {
    errors.push('Class is required')
  }

  if (
    learner.parentGuardian?.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      learner.parentGuardian.email
    )
  ) {
    errors.push('Invalid parent/guardian email')
  }

  return errors
}

const readSpreadsheet = buffer => {
  const workbook = XLSX.read(buffer, {
    type: 'buffer',
    cellDates: true
  })

  const firstSheet = workbook.SheetNames[0]

  if (!firstSheet) {
    throw new Error('The uploaded spreadsheet is empty.')
  }

  const sheet = workbook.Sheets[firstSheet]

  return XLSX.utils.sheet_to_json(sheet, {
    defval: '',
    raw: true
  })
}

const convertSpreadsheetRow = row => {
  const mapped = {}

  for (const [heading, value] of Object.entries(row)) {
    const field = headerAliases[normalizeHeader(heading)]

    if (field) {
      mapped[field] = value
    }
  }

  const genderText = cleanCell(mapped.gender)
  const gender = genderText
    ? genderText.charAt(0).toUpperCase() +
      genderText.slice(1).toLowerCase()
    : ''

  const guardianEmail = cleanCell(mapped.guardianEmail)

  return {
    admissionNumber: cleanCell(mapped.admissionNumber).toUpperCase(),
    firstName: cleanCell(mapped.firstName),
    lastName: cleanCell(mapped.lastName),
    dateOfBirth: parseDate(mapped.dateOfBirth),
    gender,
    grade: cleanCell(mapped.grade),
    className: cleanCell(mapped.className),
    parentGuardian: {
      name: cleanCell(mapped.guardianName),
      relationship: cleanCell(mapped.relationship),
      phone: cleanCell(mapped.guardianPhone),
      email: guardianEmail.toLowerCase()
    }
  }
}

// GET all learners
router.get('/', adminAccess, async (req, res) => {
  try {
    const { grade, className, status, search } = req.query

    const filter = {}

    if (grade) filter.grade = grade
    if (className) filter.className = className
    if (status) filter.status = status

    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { admissionNumber: { $regex: search, $options: 'i' } }
      ]
    }

    const learners = await Learner.find(filter)
      .select('-__v')
      .sort({ grade: 1, className: 1, lastName: 1 })

    res.json({
      count: learners.length,
      learners
    })
  } catch (error) {
    console.error('Get learners error:', error)
    res.status(500).json({
      message: 'Failed to retrieve learners'
    })
  }
})

// PREVIEW bulk learner spreadsheet. This does not save records.
router.post(
  '/bulk-preview',
  adminAccess,
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'Please select an Excel or CSV file.'
        })
      }

      const spreadsheetRows = readSpreadsheet(req.file.buffer)

      if (spreadsheetRows.length === 0) {
        return res.status(400).json({
          message: 'The spreadsheet contains no learner records.'
        })
      }

      if (spreadsheetRows.length > MAX_ROWS) {
        return res.status(400).json({
          message: `A maximum of ${MAX_ROWS} learner rows can be uploaded at once.`
        })
      }

      const seenNumbers = new Set()
      const admissionNumbers = []

      const rows = spreadsheetRows.map((spreadsheetRow, index) => {
        const learner = convertSpreadsheetRow(spreadsheetRow)
        const errors = validateLearner(learner)

        const admissionNumber = learner.admissionNumber

        if (admissionNumber) {
          if (seenNumbers.has(admissionNumber)) {
            errors.push('Duplicate admission number within this spreadsheet')
          } else {
            seenNumbers.add(admissionNumber)
            admissionNumbers.push(admissionNumber)
          }
        }

        return {
          rowNumber: index + 2,
          learner,
          errors
        }
      })

      const existingLearners = await Learner.find({
        admissionNumber: { $in: admissionNumbers }
      }).select('admissionNumber')

      const existingNumbers = new Set(
        existingLearners.map(item => item.admissionNumber)
      )

      rows.forEach(row => {
        if (existingNumbers.has(row.learner.admissionNumber)) {
          row.errors.push('Admission number already exists in the school database')
        }
      })

      const validCount = rows.filter(row => row.errors.length === 0).length
      const invalidCount = rows.length - validCount

      res.json({
        message: 'Spreadsheet processed successfully. Review the results before importing.',
        filename: req.file.originalname,
        totalRows: rows.length,
        validCount,
        invalidCount,
        rows
      })
    } catch (error) {
      console.error('Bulk learner preview error:', error)

      res.status(400).json({
        message: error.message || 'Could not process the uploaded spreadsheet.'
      })
    }
  }
)

// CONFIRM bulk learner import.
router.post('/bulk-import', adminAccess, async (req, res) => {
  try {
    const { learners } = req.body

    if (!Array.isArray(learners) || learners.length === 0) {
      return res.status(400).json({
        message: 'No learner records were supplied for import.'
      })
    }

    if (learners.length > MAX_ROWS) {
      return res.status(400).json({
        message: `A maximum of ${MAX_ROWS} learners can be imported at once.`
      })
    }

    const seenNumbers = new Set()
    const cleanedLearners = []

    for (let index = 0; index < learners.length; index++) {
      const item = learners[index]

      const learner = {
        admissionNumber: cleanCell(item.admissionNumber).toUpperCase(),
        firstName: cleanCell(item.firstName),
        lastName: cleanCell(item.lastName),
        dateOfBirth: parseDate(item.dateOfBirth),
        gender: cleanCell(item.gender),
        grade: cleanCell(item.grade),
        className: cleanCell(item.className),
        parentGuardian: {
          name: cleanCell(item.parentGuardian?.name),
          relationship: cleanCell(item.parentGuardian?.relationship),
          phone: cleanCell(item.parentGuardian?.phone),
          email: cleanCell(item.parentGuardian?.email).toLowerCase()
        }
      }

      const errors = validateLearner(learner)

      if (errors.length) {
        return res.status(400).json({
          message: `Learner record ${index + 1} is invalid.`,
          errors
        })
      }

      if (seenNumbers.has(learner.admissionNumber)) {
        return res.status(409).json({
          message: `Duplicate admission number ${learner.admissionNumber} in the import.`
        })
      }

      seenNumbers.add(learner.admissionNumber)
      cleanedLearners.push({
        ...learner,
        createdBy: req.staff._id
      })
    }

    const existingLearners = await Learner.find({
      admissionNumber: {
        $in: Array.from(seenNumbers)
      }
    }).select('admissionNumber')

    if (existingLearners.length > 0) {
      return res.status(409).json({
        message: 'Some admission numbers already exist. Please preview the spreadsheet again.',
        duplicates: existingLearners.map(item => item.admissionNumber)
      })
    }

    const importedLearners = await Learner.insertMany(
      cleanedLearners,
      { ordered: true }
    )

    res.status(201).json({
      message: 'Learners imported successfully.',
      importedCount: importedLearners.length
    })
  } catch (error) {
    console.error('Bulk learner import error:', error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A duplicate admission number was detected. Please review the import.'
      })
    }

    res.status(500).json({
      message: 'Failed to import learner records.'
    })
  }
})

// GET one learner
router.get('/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid learner ID'
      })
    }

    const learner = await Learner.findById(req.params.id)
      .select('-__v')

    if (!learner) {
      return res.status(404).json({
        message: 'Learner not found'
      })
    }

    res.json({ learner })
  } catch (error) {
    console.error('Get learner error:', error)
    res.status(500).json({
      message: 'Failed to retrieve learner'
    })
  }
})

// CREATE learner
router.post('/', adminAccess, async (req, res) => {
  try {
    const {
      admissionNumber,
      firstName,
      lastName,
      dateOfBirth,
      gender,
      grade,
      className,
      parentGuardian
    } = req.body

    if (
      !admissionNumber ||
      !firstName ||
      !lastName ||
      !dateOfBirth ||
      !gender ||
      !grade ||
      !className
    ) {
      return res.status(400).json({
        message: 'Please complete all required learner details'
      })
    }

    if (!allowedGrades.includes(grade)) {
      return res.status(400).json({
        message: 'Invalid grade selected'
      })
    }

    const validDate = new Date(dateOfBirth)

    if (Number.isNaN(validDate.getTime())) {
      return res.status(400).json({
        message: 'Invalid date of birth'
      })
    }

    if (validDate > new Date()) {
      return res.status(400).json({
        message: 'Date of birth cannot be in the future'
      })
    }

    if (!allowedGenders.includes(gender)) {
      return res.status(400).json({
        message: 'Invalid gender selected'
      })
    }

    const existingLearner = await Learner.findOne({
      admissionNumber: admissionNumber.trim().toUpperCase()
    })

    if (existingLearner) {
      return res.status(409).json({
        message: 'This admission number already exists'
      })
    }

    const learner = await Learner.create({
      admissionNumber,
      firstName,
      lastName,
      dateOfBirth,
      gender,
      grade,
      className,
      parentGuardian,
      createdBy: req.staff._id
    })

    res.status(201).json({
      message: 'Learner added successfully',
      learner
    })
  } catch (error) {
    console.error('Create learner error:', error)

    res.status(500).json({
      message: 'Failed to add learner'
    })
  }
})

// UPDATE learner
router.patch('/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid learner ID'
      })
    }

    const allowedFields = [
      'admissionNumber',
      'firstName',
      'lastName',
      'dateOfBirth',
      'gender',
      'grade',
      'className',
      'parentGuardian'
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid learner details provided'
      })
    }

    if (
      updates.grade &&
      !allowedGrades.includes(updates.grade)
    ) {
      return res.status(400).json({
        message: 'Invalid grade selected'
      })
    }

    if (
      updates.gender &&
      !allowedGenders.includes(updates.gender)
    ) {
      return res.status(400).json({
        message: 'Invalid gender selected'
      })
    }

    if (updates.dateOfBirth) {
      const date = new Date(updates.dateOfBirth)

      if (
        Number.isNaN(date.getTime()) ||
        date > new Date()
      ) {
        return res.status(400).json({
          message: 'Invalid date of birth'
        })
      }

      updates.dateOfBirth = date
    }

    if (updates.admissionNumber) {
      updates.admissionNumber = updates.admissionNumber
        .trim()
        .toUpperCase()

      const duplicate = await Learner.findOne({
        admissionNumber: updates.admissionNumber,
        _id: { $ne: req.params.id }
      })

      if (duplicate) {
        return res.status(409).json({
          message: 'This admission number already exists'
        })
      }
    }

    const learner = await Learner.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    ).select('-__v')

    if (!learner) {
      return res.status(404).json({
        message: 'Learner not found'
      })
    }

    res.json({
      message: 'Learner updated successfully',
      learner
    })
  } catch (error) {
    console.error('Update learner error:', error)

    res.status(500).json({
      message: 'Failed to update learner'
    })
  }
})

// UPDATE learner status
router.patch('/:id/status', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid learner ID'
      })
    }

    const { status } = req.body

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid learner status'
      })
    }

    const learner = await Learner.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true
      }
    ).select('-__v')

    if (!learner) {
      return res.status(404).json({
        message: 'Learner not found'
      })
    }

    res.json({
      message: 'Learner status updated successfully',
      learner
    })
  } catch (error) {
    console.error('Update learner status error:', error)

    res.status(500).json({
      message: 'Failed to update learner status'
    })
  }
})

// DELETE learner
router.delete('/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid learner ID'
      })
    }

    const learner = await Learner.findById(req.params.id)

    if (!learner) {
      return res.status(404).json({
        message: 'Learner not found'
      })
    }

    await Learner.findByIdAndDelete(req.params.id)

    return res.json({
      message: 'Learner deleted successfully'
    })
  } catch (error) {
    console.error('Delete learner error:', error)

    return res.status(500).json({
      message: 'Failed to delete learner'
    })
  }
})

module.exports = router
