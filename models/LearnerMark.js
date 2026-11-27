
const mongoose = require('mongoose')

const learnerMarkSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      required: true
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Learner',
      required: true
    },

    mark: {
      type: Number,
      min: 0,
      default: null
    },

    comment: {
      type: String,
      trim: true,
      default: ''
    },

    capturedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },

    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null
    }
  },
  {
    timestamps: true
  }
)

// One mark per learner for each assessment
learnerMarkSchema.index(
  { assessment: 1, learner: 1 },
  { unique: true }
)

module.exports = mongoose.model('LearnerMark', learnerMarkSchema)
