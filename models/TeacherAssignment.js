
const mongoose = require('mongoose')

const teacherAssignmentSchema = new mongoose.Schema(
  {
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },

    grade: {
      type: String,
      required: true,
      enum: [
        'Grade R',
        'Grade 1',
        'Grade 2',
        'Grade 3',
        'Grade 4',
        'Grade 5',
        'Grade 6',
        'Grade 7',
        'Grade 8',
        'Grade 9',
        'Grade 10',
        'Grade 11',
        'Grade 12'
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

    academicYear: {
      type: String,
      required: true,
      trim: true
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
)

// Prevent duplicate teacher, class, subject and year assignments.
teacherAssignmentSchema.index(
  {
    teacher: 1,
    grade: 1,
    className: 1,
    subject: 1,
    academicYear: 1
  },
  {
    unique: true
  }
)

// Help retrieve assignments for a particular class and year.
teacherAssignmentSchema.index({
  grade: 1,
  className: 1,
  academicYear: 1
})

module.exports = mongoose.model(
  'TeacherAssignment',
  teacherAssignmentSchema
)
