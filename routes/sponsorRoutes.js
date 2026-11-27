
const express = require('express')
const mongoose = require('mongoose')
const router = express.Router()

const Sponsor = require('../models/Sponsor')
const Donation = require('../models/Donation')
const SponsorEnquiry = require('../models/SponsorEnquiry')

const { protect, authorize } = require('../middleware/authMiddleware')

const {
  sendSponsorNotification
} = require('../services/sendParentNotification')

const adminAccess = [
  protect,
  authorize('super_admin', 'principal', 'admin')
]

const validSponsorshipTypes = [
  'Monetary',
  'Goods',
  'Services',
  'Mixed',
  'Other'
]

// ================================
// PUBLICLY VISIBLE SPONSORS
// ================================

router.get('/public', async (req, res) => {
  try {
    const sponsors = await Sponsor.find({
      status: 'Active',
      isPublic: true
    })
      .select('organizationName website sponsorshipType description')
      .sort({ createdAt: -1 })
      .lean()

    return res.status(200).json({ sponsors })
  } catch (error) {
    console.error('Get public sponsors error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve public sponsors.'
    })
  }
})

// ================================
// PUBLIC SPONSOR ENQUIRIES
// ================================

// Submit a sponsorship enquiry
router.post('/enquiries', async (req, res) => {
  try {
    const {
      organizationName,
      contactPerson,
      email,
      phone,
      sponsorshipType,
      contributionDescription,
      message
    } = req.body

    if (
      !organizationName?.trim() ||
      !contactPerson?.trim() ||
      !email?.trim() ||
      !sponsorshipType ||
      !contributionDescription?.trim()
    ) {
      return res.status(400).json({
        message: 'Please complete all required fields.'
      })
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!validEmail.test(email.trim())) {
      return res.status(400).json({
        message: 'Please provide a valid email address.'
      })
    }

    if (!validSponsorshipTypes.includes(sponsorshipType)) {
      return res.status(400).json({
        message: 'Please select a valid sponsorship type.'
      })
    }

    const enquiry = await SponsorEnquiry.create({
      organizationName: organizationName.trim(),
      contactPerson: contactPerson.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || '',
      sponsorshipType,
      contributionDescription: contributionDescription.trim(),
      message: message?.trim() || ''
    })

    // Send confirmation email without affecting the saved enquiry
    try {
      await sendSponsorNotification({
        email: enquiry.email,
        contactPerson: enquiry.contactPerson,
        organizationName: enquiry.organizationName,
        referenceNumber: enquiry._id.toString(),
        type: 'enquiry_received'
      })
    } catch (emailError) {
      console.error(
        'Sponsor enquiry confirmation email failed:',
        emailError.message
      )
    }

    return res.status(201).json({
      message: 'Your partnership enquiry has been submitted successfully. The school will review your enquiry and contact you.',
      enquiryReference: enquiry._id
    })
  } catch (error) {
    console.error('Submit sponsor enquiry error:', error.message)

    return res.status(500).json({
      message: 'Unable to submit your enquiry. Please try again later.'
    })
  }
})

// ================================
// ADMIN SPONSOR ENQUIRY REVIEW
// ================================

// Get all sponsor enquiries
router.get('/enquiries', adminAccess, async (req, res) => {
  try {
    const enquiries = await SponsorEnquiry.find()
      .populate('convertedSponsor', 'organizationName status')
      .sort({ createdAt: -1 })

    return res.status(200).json({ enquiries })
  } catch (error) {
    console.error('Get sponsor enquiries error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve sponsor enquiries.'
    })
  }
})

// Update enquiry status, private notes and sponsor response

router.patch('/enquiries/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid enquiry ID.'
      })
    }

    const allowedStatuses = [
      'New',
      'Contacted',
      'Approved',
      'Declined'
    ]

    const existingEnquiry = await SponsorEnquiry.findById(
      req.params.id
    )

    if (!existingEnquiry) {
      return res.status(404).json({
        message: 'Sponsor enquiry not found.'
      })
    }

    const updates = {}

    if (req.body.status !== undefined) {
      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({
          message: 'Invalid enquiry status.'
        })
      }

      updates.status = req.body.status
    }

    if (req.body.notes !== undefined) {
      if (typeof req.body.notes !== 'string') {
        return res.status(400).json({
          message: 'Admin notes must be text.'
        })
      }

      updates.notes = req.body.notes.trim()
    }

    let newResponseMessage = ''

    if (req.body.responseMessage !== undefined) {
      if (typeof req.body.responseMessage !== 'string') {
        return res.status(400).json({
          message: 'Sponsor response message must be text.'
        })
      }

      if (req.body.responseMessage.length > 3000) {
        return res.status(400).json({
          message: 'Sponsor response message cannot exceed 3000 characters.'
        })
      }

      newResponseMessage = req.body.responseMessage.trim()
    }

    const statusChanged =
      updates.status !== undefined &&
      updates.status !== existingEnquiry.status

    // Only save a new sponsor message when the status changes
    // and the admin has written a new, non-empty message.
    if (statusChanged && newResponseMessage) {
      updates.responseMessage = newResponseMessage
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid enquiry updates were provided.'
      })
    }

    const enquiry = await SponsorEnquiry.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    ).populate('convertedSponsor', 'organizationName status')

    if (!enquiry) {
      return res.status(404).json({
        message: 'Sponsor enquiry not found.'
      })
    }

    // Send a status notification only when the status changes.
    // Pass only the newly written message, never the old saved one.
    let emailSent = false

    if (statusChanged) {
      try {
        await sendSponsorNotification({
          email: enquiry.email,
          contactPerson: enquiry.contactPerson,
          organizationName: enquiry.organizationName,
          referenceNumber: enquiry._id.toString(),
          type: 'status_update',
          status: enquiry.status,
          responseMessage: newResponseMessage
        })

        emailSent = true
      } catch (emailError) {
        console.error(
          'Sponsor status update email failed:',
          emailError.message
        )
      }
    }

    return res.status(200).json({
      message: 'Sponsor enquiry updated successfully.',
      emailSent,
      enquiry
    })
  } catch (error) {
    console.error('Update sponsor enquiry error:', error.message)

    return res.status(500).json({
      message: 'Unable to update sponsor enquiry.'
    })
  }
})


// Convert an approved enquiry into an official sponsor
router.post('/enquiries/:id/convert', adminAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid enquiry ID.'
      })
    }

    const enquiry = await SponsorEnquiry.findById(req.params.id)

    if (!enquiry) {
      return res.status(404).json({
        message: 'Sponsor enquiry not found.'
      })
    }

    if (enquiry.convertedSponsor) {
      return res.status(409).json({
        message: 'This enquiry has already been converted into a sponsor.'
      })
    }

    if (enquiry.status !== 'Approved') {
      return res.status(400).json({
        message: 'Only approved enquiries can be converted into sponsors.'
      })
    }

    const sponsor = await Sponsor.create({
      organizationName: enquiry.organizationName,
      contactPerson: enquiry.contactPerson,
      email: enquiry.email,
      phone: enquiry.phone,
      sponsorshipType: enquiry.sponsorshipType,
      description: enquiry.contributionDescription,
      status: 'Prospective',
      isPublic: false,
      notes: enquiry.notes || ''
    })

    enquiry.convertedSponsor = sponsor._id
    await enquiry.save()

    return res.status(201).json({
      message: 'Enquiry successfully converted into an official sponsor record.',
      sponsor,
      enquiry
    })
  } catch (error) {
    console.error('Convert sponsor enquiry error:', error.message)

    return res.status(500).json({
      message: 'Unable to convert this enquiry into a sponsor.'
    })
  }
})

// ================================
// SPONSOR ROUTES
// ================================

// Register a sponsor
router.post('/sponsors', adminAccess, async (req, res) => {
  try {
    const {
      organizationName,
      contactPerson,
      email,
      phone,
      website,
      address,
      sponsorshipType,
      description,
      status,
      isPublic,
      notes
    } = req.body

    if (!organizationName?.trim()) {
      return res.status(400).json({
        message: 'Sponsor or organization name is required.'
      })
    }

    const sponsor = await Sponsor.create({
      organizationName,
      contactPerson,
      email,
      phone,
      website,
      address,
      sponsorshipType,
      description,
      status,
      isPublic: isPublic === true,
      notes
    })

    return res.status(201).json({
      message: 'Sponsor registered successfully.',
      sponsor
    })
  } catch (error) {
    console.error('Register sponsor error:', error.message)

    return res.status(500).json({
      message: 'Unable to register sponsor.'
    })
  }
})

// Get all sponsors
router.get('/sponsors', adminAccess, async (req, res) => {
  try {
    const sponsors = await Sponsor.find()
      .sort({ createdAt: -1 })

    return res.status(200).json({ sponsors })
  } catch (error) {
    console.error('Get sponsors error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve sponsors.'
    })
  }
})

// Update sponsor
router.patch('/sponsors/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid sponsor ID.'
      })
    }

    const allowedFields = [
      'organizationName',
      'contactPerson',
      'email',
      'phone',
      'website',
      'address',
      'sponsorshipType',
      'description',
      'status',
      'isPublic',
      'notes'
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (
      updates.organizationName !== undefined &&
      !updates.organizationName.trim()
    ) {
      return res.status(400).json({
        message: 'Sponsor name cannot be empty.'
      })
    }

    if (
      updates.email !== undefined &&
      updates.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)
    ) {
      return res.status(400).json({
        message: 'Please provide a valid sponsor email.'
      })
    }

    const sponsor = await Sponsor.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    )

    if (!sponsor) {
      return res.status(404).json({
        message: 'Sponsor not found.'
      })
    }

    return res.status(200).json({
      message: 'Sponsor updated successfully.',
      sponsor
    })
  } catch (error) {
    console.error('Update sponsor error:', error.message)

    return res.status(500).json({
      message: 'Unable to update sponsor.'
    })
  }
})

// Delete sponsor
router.delete('/sponsors/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid sponsor ID.'
      })
    }

    const linkedDonations = await Donation.exists({
      sponsor: req.params.id
    })

    if (linkedDonations) {
      return res.status(409).json({
        message: 'This sponsor has donation records. Deactivate the sponsor instead of deleting it.'
      })
    }

    const sponsor = await Sponsor.findByIdAndDelete(req.params.id)

    if (!sponsor) {
      return res.status(404).json({
        message: 'Sponsor not found.'
      })
    }

    return res.status(200).json({
      message: 'Sponsor deleted successfully.'
    })
  } catch (error) {
    console.error('Delete sponsor error:', error.message)

    return res.status(500).json({
      message: 'Unable to delete sponsor.'
    })
  }
})

// ================================
// DONATION ROUTES
// ================================

// Record a donation
router.post('/donations', adminAccess, async (req, res) => {
  try {
    const {
      sponsor,
      donorName,
      donorEmail,
      donorPhone,
      donationType,
      amount,
      description,
      donationDate,
      paymentMethod,
      referenceNumber,
      status,
      notes
    } = req.body

    if (!donorName?.trim() || !description?.trim() || !donationType) {
      return res.status(400).json({
        message: 'Donor name, donation type and description are required.'
      })
    }

    const validTypes = ['Money', 'Goods', 'Services', 'Other']

    if (!validTypes.includes(donationType)) {
      return res.status(400).json({
        message: 'Invalid donation type.'
      })
    }

    const donationAmount = amount === undefined || amount === null
      ? 0
      : Number(amount)

    if (!Number.isFinite(donationAmount) || donationAmount < 0) {
      return res.status(400).json({
        message: 'Donation amount must be a valid non-negative number.'
      })
    }

    if (donationType === 'Money' && donationAmount <= 0) {
      return res.status(400).json({
        message: 'A monetary donation must have an amount greater than zero.'
      })
    }

    if (sponsor) {
      if (!mongoose.isValidObjectId(sponsor)) {
        return res.status(400).json({
          message: 'Invalid sponsor ID.'
        })
      }

      const sponsorExists = await Sponsor.exists({
        _id: sponsor
      })

      if (!sponsorExists) {
        return res.status(404).json({
          message: 'Selected sponsor was not found.'
        })
      }
    }

    const donation = await Donation.create({
      sponsor: sponsor || null,
      donorName,
      donorEmail,
      donorPhone,
      donationType,
      amount: donationAmount,
      description,
      donationDate,
      paymentMethod,
      referenceNumber,
      status,
      notes
    })

    return res.status(201).json({
      message: 'Donation recorded successfully.',
      donation
    })
  } catch (error) {
    console.error('Record donation error:', error.message)

    return res.status(500).json({
      message: 'Unable to record donation.'
    })
  }
})

// Get all donations
router.get('/donations', adminAccess, async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate('sponsor', 'organizationName')
      .sort({ donationDate: -1, createdAt: -1 })

    return res.status(200).json({ donations })
  } catch (error) {
    console.error('Get donations error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve donations.'
    })
  }
})

// Update donation
router.patch('/donations/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid donation ID.'
      })
    }

    const allowedFields = [
      'sponsor',
      'donorName',
      'donorEmail',
      'donorPhone',
      'donationType',
      'amount',
      'description',
      'donationDate',
      'paymentMethod',
      'referenceNumber',
      'status',
      'notes'
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (
      updates.donorName !== undefined &&
      !updates.donorName.trim()
    ) {
      return res.status(400).json({
        message: 'Donor name cannot be empty.'
      })
    }

    if (
      updates.description !== undefined &&
      !updates.description.trim()
    ) {
      return res.status(400).json({
        message: 'Donation description cannot be empty.'
      })
    }

    if (updates.sponsor) {
      if (!mongoose.isValidObjectId(updates.sponsor)) {
        return res.status(400).json({
          message: 'Invalid sponsor ID.'
        })
      }

      const sponsorExists = await Sponsor.exists({
        _id: updates.sponsor
      })

      if (!sponsorExists) {
        return res.status(404).json({
          message: 'Selected sponsor was not found.'
        })
      }
    }

    if (updates.sponsor === '') {
      updates.sponsor = null
    }

    if (updates.amount !== undefined) {
      updates.amount = Number(updates.amount)

      if (!Number.isFinite(updates.amount) || updates.amount < 0) {
        return res.status(400).json({
          message: 'Donation amount must be a valid non-negative number.'
        })
      }
    }

    const existingDonation = await Donation.findById(req.params.id)

    if (!existingDonation) {
      return res.status(404).json({
        message: 'Donation not found.'
      })
    }

    const finalType = updates.donationType || existingDonation.donationType
    const finalAmount = updates.amount ?? existingDonation.amount

    if (finalType === 'Money' && finalAmount <= 0) {
      return res.status(400).json({
        message: 'A monetary donation must have an amount greater than zero.'
      })
    }

    const donation = await Donation.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    ).populate('sponsor', 'organizationName')

    return res.status(200).json({
      message: 'Donation updated successfully.',
      donation
    })
  } catch (error) {
    console.error('Update donation error:', error.message)

    return res.status(500).json({
      message: 'Unable to update donation.'
    })
  }
})

// Delete donation
router.delete('/donations/:id', adminAccess, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid donation ID.'
      })
    }

    const donation = await Donation.findByIdAndDelete(req.params.id)

    if (!donation) {
      return res.status(404).json({
        message: 'Donation not found.'
      })
    }

    return res.status(200).json({
      message: 'Donation deleted successfully.'
    })
  } catch (error) {
    console.error('Delete donation error:', error.message)

    return res.status(500).json({
      message: 'Unable to delete donation.'
    })
  }
})

module.exports = router
