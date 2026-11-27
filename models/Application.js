
const mongoose = require('mongoose')

const documentSchema = new mongoose.Schema({
  fieldName: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  storagePath: {
    type: String,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false })

const applicationSchema = new mongoose.Schema({
  referenceNumber: {
    type: String,
    unique: true,
    index: true
  },

  learner: {
    name: { type: String, required: true, trim: true },
    surname: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, trim: true },
    grade: { type: String, required: true },
    previousSchool: { type: String, trim: true }
  },

  parent: {
    name: { type: String, required: true, trim: true },
    surname: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    address: { type: String, required: true, trim: true }
  },

  additionalInfo: {
    type: String,
    trim: true,
    default: ''
  },

  documents: [documentSchema],

  status: {
    type: String,
    enum: ['Pending', 'Under Review', 'Approved', 'Unsuccessful'],
    default: 'Pending'
  },

  outstandingDocuments: [{
    type: String
  }]

}, {
  timestamps: true
})

module.exports = mongoose.model('Application', applicationSchema)
