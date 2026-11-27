
const express = require('express')
const router = express.Router()
const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const { rateLimit } = require('express-rate-limit')

const Application = require('../models/Application')
const TrackingOTP = require('../models/TrackingOTP')
const { sendTrackingOTP } = require('../services/emailService')

const COOKIE_NAME = 'masibambane_tracking'
const SESSION_DURATION = 10 * 60 * 1000
const OTP_COOLDOWN = 60 * 1000

const GENERIC_OTP_MESSAGE =
  'If the details match an application, a verification code will be sent to the registered email address.'

// Rate limit OTP requests: 5 requests per 15 minutes per IP.
const requestOTPLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many verification requests. Please try again later.'
  }
})

// Rate limit OTP verification: 10 requests per 15 minutes per IP.
const verifyOTPLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many verification attempts. Please try again later.'
  }
})

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: SESSION_DURATION,
  path: '/api/tracking'
}

const clearCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/api/tracking'
}

// Request verification code
router.post(
  '/request-verification',
  requestOTPLimiter,
  async (req, res) => {
    try {
      const { referenceNumber, email } = req.body

      if (!referenceNumber || !email) {
        return res.status(400).json({
          message: 'Application reference and email are required.'
        })
      }

      const application = await Application.findOne({
        referenceNumber: referenceNumber.trim().toUpperCase(),
        'parent.email': email.trim().toLowerCase()
      })

      // Do not reveal whether an application exists.
      if (!application) {
        return res.status(200).json({
          message: GENERIC_OTP_MESSAGE
        })
      }

      // Prevent repeated OTP emails within 60 seconds.
      const recentOTP = await TrackingOTP.findOne({
        application: application._id,
        createdAt: {
          $gt: new Date(Date.now() - OTP_COOLDOWN)
        }
      })

      if (recentOTP) {
        return res.status(200).json({
          message: GENERIC_OTP_MESSAGE
        })
      }

      const otp = crypto.randomInt(100000, 1000000).toString()

      const codeHash = crypto
        .createHash('sha256')
        .update(otp)
        .digest('hex')

      await TrackingOTP.deleteMany({
        application: application._id
      })

      await TrackingOTP.create({
        application: application._id,
        codeHash,
        expiresAt: new Date(Date.now() + SESSION_DURATION)
      })

      try {
        await sendTrackingOTP(application.parent.email, otp)
      } catch (emailError) {
        await TrackingOTP.deleteMany({
          application: application._id
        })

        console.error('OTP email delivery failed:', emailError.message)

        return res.status(503).json({
          message: 'Unable to process your request. Please try again later.'
        })
      }

      return res.status(200).json({
        message: GENERIC_OTP_MESSAGE
      })

    } catch (error) {
      console.error('Tracking verification error:', error.message)

      return res.status(500).json({
        message: 'Unable to process your request.'
      })
    }
  }
)

// Verify OTP and create a protected tracking session
router.post(
  '/verify-otp',
  verifyOTPLimiter,
  async (req, res) => {
    try {
      const { referenceNumber, email, otp } = req.body

      if (!referenceNumber || !email || !otp) {
        return res.status(400).json({
          message: 'Reference number, email and verification code are required.'
        })
      }

      if (!/^\d{6}$/.test(String(otp))) {
        return res.status(400).json({
          message: 'Invalid verification code.'
        })
      }

      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured.')
      }

      const application = await Application.findOne({
        referenceNumber: referenceNumber.trim().toUpperCase(),
        'parent.email': email.trim().toLowerCase()
      })

      if (!application) {
        return res.status(400).json({
          message: 'Invalid or expired verification code.'
        })
      }

      const verification = await TrackingOTP.findOne({
        application: application._id,
        expiresAt: { $gt: new Date() }
      })

      if (!verification) {
        return res.status(400).json({
          message: 'Invalid or expired verification code.'
        })
      }

      if (verification.attempts >= 5) {
        await TrackingOTP.deleteOne({
          _id: verification._id
        })

        return res.status(429).json({
          message: 'Too many attempts. Please request a new code.'
        })
      }

      const submittedHash = crypto
        .createHash('sha256')
        .update(String(otp))
        .digest('hex')

      const submittedBuffer = Buffer.from(submittedHash, 'hex')
      const storedBuffer = Buffer.from(verification.codeHash, 'hex')

      const isValid =
        submittedBuffer.length === storedBuffer.length &&
        crypto.timingSafeEqual(submittedBuffer, storedBuffer)

      if (!isValid) {
        verification.attempts += 1
        await verification.save()

        return res.status(400).json({
          message: 'Invalid or expired verification code.'
        })
      }

      await TrackingOTP.deleteOne({
        _id: verification._id
      })

      const trackingToken = jwt.sign(
        {
          applicationId: application._id.toString(),
          purpose: 'application-tracking'
        },
        process.env.JWT_SECRET,
        {
          expiresIn: '10m'
        }
      )

      res.cookie(
        COOKIE_NAME,
        trackingToken,
        cookieOptions
      )

      return res.status(200).json({
        message: 'Email verified successfully.',
        expiresIn: 600
      })

    } catch (error) {
      console.error('OTP verification error:', error.message)

      return res.status(500).json({
        message: 'Unable to verify your code.'
      })
    }
  }
)

// Protected tracking status endpoint
router.get('/status', async (req, res) => {
  try {
    const token = req.cookies?.[COOKIE_NAME]

    if (!token || !process.env.JWT_SECRET) {
      return res.status(401).json({
        message: 'Please verify your email to view your application.'
      })
    }

    let decoded

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (error) {
      res.clearCookie(COOKIE_NAME, clearCookieOptions)

      return res.status(401).json({
        message: 'Your tracking session has expired. Please verify your email again.'
      })
    }

    if (
      decoded.purpose !== 'application-tracking' ||
      !decoded.applicationId
    ) {
      res.clearCookie(COOKIE_NAME, clearCookieOptions)

      return res.status(401).json({
        message: 'Invalid tracking session.'
      })
    }

    const application = await Application.findById(
      decoded.applicationId
    ).select(
      'referenceNumber status outstandingDocuments createdAt'
    )

    if (!application) {
      res.clearCookie(COOKIE_NAME, clearCookieOptions)

      return res.status(404).json({
        message: 'Application could not be found.'
      })
    }

    return res.status(200).json({
      application: {
        referenceNumber: application.referenceNumber,
        status: application.status,
        outstandingDocuments: application.outstandingDocuments,
        submittedAt: application.createdAt
      }
    })

  } catch (error) {
    console.error('Tracking status error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve application status.'
    })
  }
})

// End tracking session
router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, clearCookieOptions)

  return res.status(200).json({
    message: 'Tracking session ended.'
  })
})

module.exports = router
