
const mongoose = require('mongoose')

const learnerSchema = new mongoose.Schema(
  {
    admissionNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    firstName: {
      type: String,
      required: true,
      trim: true
    },

    lastName: {
      type: String,
      required: true,
      trim: true
    },

    dateOfBirth: {
      type: Date,
      required: true
    },

    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: true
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

    parentGuardian: {
      name: {
        type: String,
        trim: true
      },
      relationship: {
        type: String,
        trim: true
      },
      phone: {
        type: String,
        trim: true
      },
      email: {
        type: String,
        trim: true,
        lowercase: true
      }
    },

    status: {
      type: String,
      enum: ['Active', 'Transferred', 'Withdrawn'],
      default: 'Active'
    },

    admittedAt: {
      type: Date,
      default: Date.now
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

learnerSchema.index({ grade: 1, className: 1 })
learnerSchema.index({ lastName: 1, firstName: 1 })

module.exports = mongoose.model('Learner', learnerSchema)
