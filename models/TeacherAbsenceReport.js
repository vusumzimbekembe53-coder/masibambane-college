
const mongoose = require('mongoose')

const teacherAbsenceReportSchema = new mongoose.Schema(
  {
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },

    absenceType: {
      type: String,
      enum: ['Sick Leave', 'Personal Leave', 'Family Responsibility', 'Other'],
      required: true
    },

    startDate: {
      type: Date,
      required: true
    },

    endDate: {
      type: Date,
      required: true
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500
    },

    additionalNotes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: ''
    },

    // Optional doctor's note attachment
    doctorsNote: {
      fileName: {
        type: String,
        default: ''
      },
      originalName: {
        type: String,
        default: ''
      },
      mimeType: {
        type: String,
        default: ''
      },
      fileSize: {
        type: Number,
        default: 0
      },
      storagePath: {
        type: String,
        default: ''
      }
    },

    status: {
      type: String,
      enum: ['Pending', 'Reviewed', 'Approved', 'Declined'],
      default: 'Pending'
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model(
  'TeacherAbsenceReport',
  teacherAbsenceReportSchema
)
