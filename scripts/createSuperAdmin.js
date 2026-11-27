
require('dotenv').config()

const mongoose = require('mongoose')
const Staff = require('../models/Staff')

const createSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI)

    const existingAdmin = await Staff.findOne({
      role: 'super_admin'
    })

    if (existingAdmin) {
      console.log('A Super Admin account already exists.')
      return
    }

    const {
      SUPER_ADMIN_FIRST_NAME,
      SUPER_ADMIN_LAST_NAME,
      SUPER_ADMIN_EMAIL,
      SUPER_ADMIN_PASSWORD
    } = process.env

    if (
      !SUPER_ADMIN_FIRST_NAME ||
      !SUPER_ADMIN_LAST_NAME ||
      !SUPER_ADMIN_EMAIL ||
      !SUPER_ADMIN_PASSWORD
    ) {
      throw new Error('Missing Super Admin details in .env file.')
    }

    if (SUPER_ADMIN_PASSWORD.length < 12) {
      throw new Error('Super Admin password must be at least 12 characters.')
    }

    const existingEmail = await Staff.findOne({
      email: SUPER_ADMIN_EMAIL.toLowerCase().trim()
    })

    if (existingEmail) {
      throw new Error('This email is already registered.')
    }

    await Staff.create({
      firstName: SUPER_ADMIN_FIRST_NAME,
      lastName: SUPER_ADMIN_LAST_NAME,
      email: SUPER_ADMIN_EMAIL,
      password: SUPER_ADMIN_PASSWORD,
      role: 'super_admin',
      isActive: true
    })

    console.log('Super Admin account created successfully.')
  } catch (error) {
    console.error('Setup failed:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

createSuperAdmin()
