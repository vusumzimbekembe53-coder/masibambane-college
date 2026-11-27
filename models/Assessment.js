const mongoose = require('mongoose')

const assessmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      trim: true,
      default: ''
    },

    grade: {
      type: String,
      required: true,
      enum: [
        'Grade R',
        'Grade 1', 'Grade 2', 'Grade 3',
        'Grade 4', 'Grade 5', 'Grade 6',
        'Grade 7', 'Grade 8', 'Grade 9',
        'Grade 10', 'Grade 11', 'Grade 12'
      ]
    },

    className: {
      type: String,
      required: true,
      trim: true
    },

    subject: {
      type: String,
      required: true,
      trim: true
    },

    // Teacher selected by the administrator
    assignedTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },

    term: {
      type: Number,
      required: true,
      min: 1,
      max: 4
    },

    academicYear: {
      type: Number,
      required: true
    },

    maximumMark: {
      type: Number,
      required: true,
      min: 1
    },

    assessmentDate: {
      type: Date,
      default: null
    },

    // Uploaded assessment document
    document: {
      fileName: {
        type: String,
        default: null
      },

      originalName: {
        type: String,
        default: null
      },

      mimeType: {
        type: String,
        default: null
      },

      fileSize: {
        type: Number,
        default: null
      },

      storagePath: {
        type: String,
        default: null
      },

      uploadedAt: {
        type: Date,
        default: null
      }
    },

    status: {
      type: String,
      enum: ['Open', 'Closed', 'Archived'],
      default: 'Open'
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    }
  },
  {
    timestamps: true
  }
)

assessmentSchema.index({
  grade: 1,
  className: 1,
  subject: 1,
  term: 1,
  academicYear: 1
})

// Helps retrieve assessments assigned to a specific teacher
assessmentSchema.index({
  assignedTeacher: 1,
  academicYear: -1
})

module.exports = mongoose.model('Assessment', assessmentSchema)