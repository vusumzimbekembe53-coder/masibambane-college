
const mongoose = require('mongoose')

const schoolDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Document title is required.'],
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },

    category: {
      type: String,
      enum: [
        'Timetable',
        'Lesson Plans',
        'Learning Resources',
        'Policies',
        'Notices',
        'Other'
      ],
      required: true,
      default: 'Other'
    },

    // How this document is assigned
    assignmentType: {
      type: String,
      enum: ['Individual', 'Grade', 'All Teachers'],
      default: 'All Teachers',
      required: true
    },

    // Used for individual teacher timetables
    assignedTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null
    },

    // Used for grade-based lesson plans
    assignedGrade: {
      type: String,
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
      ],
      default: null
    },

    subject: {
      type: String,
      trim: true,
      default: ''
    },

    term: {
      type: String,
      enum: ['Term 1', 'Term 2', 'Term 3', 'Term 4', ''],
      default: ''
    },

    academicYear: {
      type: Number,
      min: 2020,
      max: 2100,
      default: null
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

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null
    },

    status: {
      type: String,
      enum: ['Active', 'Archived'],
      default: 'Active'
    }
  },
  {
    timestamps: true
  }
)

// Assignment validation
schoolDocumentSchema.pre('validate', function () {
  if (this.assignmentType === 'Individual') {
    if (!this.assignedTeacher) {
      this.invalidate(
        'assignedTeacher',
        'Please select a teacher for an individual document.'
      )
    }

    this.assignedGrade = null
  }

  if (this.assignmentType === 'Grade') {
    if (!this.assignedGrade) {
      this.invalidate(
        'assignedGrade',
        'Please select a grade for this document.'
      )
    }

    this.assignedTeacher = null
  }

  if (this.assignmentType === 'All Teachers') {
    this.assignedTeacher = null
    this.assignedGrade = null
  }
})

module.exports = mongoose.model(
  'SchoolDocument',
  schoolDocumentSchema
)
