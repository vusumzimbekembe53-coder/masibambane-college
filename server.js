
const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const cookieParser = require('cookie-parser')

// Load environment variables before importing routes and configuration
dotenv.config()

const connectDB = require('./config/db')

// Route imports
const admissionRoutes = require('./routes/admissionRoutes')
const trackingRoutes = require('./routes/trackingRoutes')
const staffRoutes = require('./routes/staffRoutes')
const sponsorRoutes = require('./routes/sponsorRoutes')
const announcementRoutes = require('./routes/announcementRoutes')
const schoolDocumentRoutes = require('./routes/schoolDocumentRoutes')
const teacherAbsenceRoutes = require('./routes/teacherAbsenceRoutes')
const learnerRoutes = require('./routes/learnerRoutes')
const teacherAssignmentRoutes = require('./routes/teacherAssignmentRoutes')
const assessmentRoutes = require('./routes/assessmentRoutes')
const learnerMarkRoutes = require('./routes/learnerMarkRoutes')
const galleryRoutes = require('./routes/galleryRoutes')

const app = express()

// Basic security
app.disable('x-powered-by')

// Frontend URL
const allowedOrigin =
  process.env.CLIENT_URL || 'http://localhost:5173'

// CORS configuration
app.use(cors({
  origin: allowedOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

// Request parsing
app.use(express.json({
  limit: '10mb'
}))

app.use(express.urlencoded({
  extended: true,
  limit: '10mb'
}))

app.use(cookieParser())

// API routes
app.use('/api/admissions', admissionRoutes)
app.use('/api/tracking', trackingRoutes)
app.use('/api/staff', staffRoutes)
app.use('/api/sponsors', sponsorRoutes)
app.use('/api/announcements', announcementRoutes)
app.use('/api/school-documents', schoolDocumentRoutes)
app.use('/api/teacher-absence', teacherAbsenceRoutes)
app.use('/api/learners', learnerRoutes)
app.use('/api/teacher-assignments', teacherAssignmentRoutes)
app.use('/api/assessments', assessmentRoutes)
app.use('/api/learner-marks', learnerMarkRoutes)
app.use('/api/gallery', galleryRoutes)

// API health check
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Masibambane College API is running',
    status: 'OK'
  })
})

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: 'The requested API endpoint does not exist.'
  })
})

// Global error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error.message)

  if (res.headersSent) {
    return next(error)
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      message: 'The uploaded request is too large. Please reduce the file size or split the import.'
    })
  }

  res.status(500).json({
    message: 'An unexpected server error occurred.'
  })
})

const PORT = process.env.PORT || 5000

const startServer = async () => {
  try {
    await connectDB()

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
