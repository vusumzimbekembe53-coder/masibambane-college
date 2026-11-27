
const jwt = require('jsonwebtoken')
const Staff = require('../models/Staff')

const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.masibambane_staff

    if (!token) {
      return res.status(401).json({
        message: 'Please log in to continue.'
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (decoded.purpose !== 'staff-authentication') {
      return res.status(401).json({
        message: 'Invalid authentication token.'
      })
    }

    const staff = await Staff.findById(decoded.staffId)

    if (!staff || !staff.isActive) {
      return res.status(401).json({
        message: 'Your account is inactive or no longer exists.'
      })
    }

    req.staff = staff

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Session expired or invalid. Please log in again.'
    })
  }
}

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.staff || !roles.includes(req.staff.role)) {
      return res.status(403).json({
        message: 'You do not have permission to access this resource.'
      })
    }

    next()
  }
}

module.exports = {
  protect,
  authorize
}
