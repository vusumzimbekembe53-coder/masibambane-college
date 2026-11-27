
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const sharedCategories = [
  'All',
  'Learning Resources',
  'Policies',
  'Notices',
  'Other'
]

const initialAbsenceForm = {
  absenceType: 'Sick Leave',
  startDate: '',
  endDate: '',
  reason: '',
  additionalNotes: ''
}

function TeacherDashboard() {
  const navigate = useNavigate()

  const [staff, setStaff] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('dashboard')

  const [assignments, setAssignments] = useState([])
  const [assignmentLoading, setAssignmentLoading] = useState(false)
  const [assignmentError, setAssignmentError] = useState('')
  const [downloadingAssessmentId, setDownloadingAssessmentId] = useState(null)

  // TEACHER ASSESSMENTS
  const [assessments, setAssessments] = useState([])
  const [assessmentLoading, setAssessmentLoading] = useState(false)
  const [assessmentError, setAssessmentError] = useState('')

  const [announcements, setAnnouncements] = useState([])
  const [announcementLoading, setAnnouncementLoading] = useState(false)
  const [announcementError, setAnnouncementError] = useState('')

  const [documents, setDocuments] = useState([])
  const [documentLoading, setDocumentLoading] = useState(false)
  const [documentError, setDocumentError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [downloadingId, setDownloadingId] = useState(null)

  const [absenceForm, setAbsenceForm] = useState(initialAbsenceForm)
  const [absenceReports, setAbsenceReports] = useState([])
  const [absenceLoading, setAbsenceLoading] = useState(false)
  const [absenceSubmitting, setAbsenceSubmitting] = useState(false)
  const [absenceError, setAbsenceError] = useState('')
  const [absenceSuccess, setAbsenceSuccess] = useState('')

  const [doctorsNote, setDoctorsNote] = useState(null)
  const [noteError, setNoteError] = useState('')
  const [downloadingNoteId, setDownloadingNoteId] = useState(null)
  const doctorsNoteInput = useRef(null)

  // AUTHENTICATION

  useEffect(() => {
    const checkStaff = async () => {
      try {
        const response = await fetch(`${API_URL}/api/staff/me`, {
          credentials: 'include'
        })

        if (!response.ok) {
          navigate('/staff/login')
          return
        }

        const data = await response.json()

        if (data.staff.role !== 'teacher') {
          navigate('/admin/dashboard')
          return
        }

        setStaff(data.staff)
      } catch (error) {
        console.error('Teacher authentication error:', error)
        navigate('/staff/login')
      } finally {
        setLoading(false)
      }
    }

    checkStaff()
  }, [navigate])

  // TEACHER ASSIGNMENTS

  const fetchAssignments = async () => {
    setAssignmentLoading(true)
    setAssignmentError('')

    try {
      const response = await fetch(
        `${API_URL}/api/teacher-assignments`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load your teaching assignments.')
      }

      const result = Array.isArray(data)
        ? data
        : data.assignments || []

      setAssignments(result.filter(item => item.isActive !== false))
    } catch (error) {
      setAssignmentError(error.message)
    } finally {
      setAssignmentLoading(false)
    }
  }

  // TEACHER ASSESSMENTS AND MARKS

  const fetchTeacherAssessments = async () => {
    setAssessmentLoading(true)
    setAssessmentError('')

    try {
      const response = await fetch(
        `${API_URL}/api/assessments/teacher`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to load your assigned assessments.'
        )
      }

      setAssessments(
        Array.isArray(data)
          ? data
          : data.assessments || []
      )
    } catch (error) {
      setAssessmentError(error.message)
    } finally {
      setAssessmentLoading(false)
    }
  }

  // Load assessments when the teacher opens My Marks
  useEffect(() => {
    if (activeSection === 'marks' && staff) {
      fetchTeacherAssessments()
    }
  }, [activeSection, staff])

  // ANNOUNCEMENTS

  const fetchAnnouncements = async () => {
    setAnnouncementLoading(true)
    setAnnouncementError('')

    try {
      const response = await fetch(
        `${API_URL}/api/announcements/teacher`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load school announcements.')
      }

      setAnnouncements(
        Array.isArray(data) ? data : data.announcements || []
      )
    } catch (error) {
      setAnnouncementError(error.message)
    } finally {
      setAnnouncementLoading(false)
    }
  }

  // SCHOOL DOCUMENTS

  const fetchDocuments = async () => {
    setDocumentLoading(true)
    setDocumentError('')

    try {
      const response = await fetch(
        `${API_URL}/api/school-documents/teacher`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load school documents.')
      }

      setDocuments(Array.isArray(data) ? data : [])
    } catch (error) {
      setDocumentError(error.message)
    } finally {
      setDocumentLoading(false)
    }
  }

  // ABSENCE REPORTS

  const fetchAbsenceReports = async () => {
    setAbsenceLoading(true)
    setAbsenceError('')

    try {
      const response = await fetch(
        `${API_URL}/api/teacher-absence/my-reports`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load your absence reports.')
      }

      setAbsenceReports(Array.isArray(data) ? data : [])
    } catch (error) {
      setAbsenceError(error.message)
    } finally {
      setAbsenceLoading(false)
    }
  }

  useEffect(() => {
    if (!staff) return

    fetchAssignments()
    fetchAnnouncements()
    fetchDocuments()
    fetchAbsenceReports()
  }, [staff])

  // LOGOUT

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/staff/logout`, {
        method: 'POST',
        credentials: 'include'
      })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      navigate('/staff/login')
    }
  }

  // HELPERS

  const formatDate = date => {
    if (!date) return 'Date not available'

    return new Date(date).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  const formatFileSize = bytes => {
    if (!bytes) return 'Size unavailable'

    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const openSection = section => {
    setActiveSection(section)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const getStatusStyle = status => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-700'
      case 'Declined':
        return 'bg-red-100 text-red-700'
      case 'Reviewed':
        return 'bg-blue-100 text-blue-700'
      default:
        return 'bg-amber-100 text-amber-700'
    }
  }

  // DOCUMENT DOWNLOAD

  const downloadDocument = async documentItem => {
    setDownloadingId(documentItem._id)
    setDocumentError('')

    try {
      const response = await fetch(
        `${API_URL}/api/school-documents/${documentItem._id}/file?download=true`,
        { credentials: 'include' }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Unable to download document.')
      }

      const blob = await response.blob()
      const fileUrl = window.URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = fileUrl
      link.download = documentItem.originalName || documentItem.title
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => {
        window.URL.revokeObjectURL(fileUrl)
      }, 1000)
    } catch (error) {
      setDocumentError(error.message)
    } finally {
      setDownloadingId(null)
    }
  }
  

  // ASSESSMENT DOCUMENT DOWNLOAD

const downloadAssessmentDocument = async assessment => {
  setDownloadingAssessmentId(assessment._id)
  setAssessmentError('')

  try {
    const response = await fetch(
      `${API_URL}/api/assessments/${assessment._id}/file?download=true`,
      { credentials: 'include' }
    )

    if (!response.ok) {
      let message = 'Unable to download the assessment document.'

      try {
        const data = await response.json()
        message = data.message || message
      } catch {
        // Keep the default message
      }

      throw new Error(message)
    }

    const blob = await response.blob()
    const fileUrl = window.URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = fileUrl
    link.download =
      assessment.document?.originalName || 'assessment-document'

    document.body.appendChild(link)
    link.click()
    link.remove()

    window.setTimeout(() => {
      window.URL.revokeObjectURL(fileUrl)
    }, 1000)
  } catch (error) {
    setAssessmentError(error.message)
  } finally {
    setDownloadingAssessmentId(null)
  }
}
  // ABSENCE FORM

  const handleAbsenceChange = event => {
    const { name, value } = event.target

    setAbsenceForm(previous => ({
      ...previous,
      [name]: value
    }))

    setAbsenceError('')
    setAbsenceSuccess('')
  }

  const handleDoctorsNoteChange = event => {
    const file = event.target.files?.[0]

    setNoteError('')
    setAbsenceError('')

    if (!file) {
      setDoctorsNote(null)
      return
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ]

    if (!allowedTypes.includes(file.type)) {
      setNoteError('Please upload a PDF, JPG or PNG file.')
      event.target.value = ''
      setDoctorsNote(null)
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setNoteError("The doctor's note cannot exceed 5MB.")
      event.target.value = ''
      setDoctorsNote(null)
      return
    }

    setDoctorsNote(file)
  }

  const downloadDoctorsNote = async report => {
    setDownloadingNoteId(report._id)
    setAbsenceError('')

    try {
      const response = await fetch(
        `${API_URL}/api/teacher-absence/${report._id}/doctors-note`,
        { credentials: 'include' }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || "Unable to download doctor's note.")
      }

      const blob = await response.blob()
      const fileUrl = window.URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = fileUrl
      link.download = report.doctorsNote?.originalName || 'doctors-note'
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => {
        window.URL.revokeObjectURL(fileUrl)
      }, 1000)
    } catch (error) {
      setAbsenceError(error.message)
    } finally {
      setDownloadingNoteId(null)
    }
  }

  const handleAbsenceSubmit = async event => {
    event.preventDefault()

    setAbsenceSubmitting(true)
    setAbsenceError('')
    setAbsenceSuccess('')
    setNoteError('')

    try {
      const formData = new FormData()

      Object.entries(absenceForm).forEach(([key, value]) => {
        formData.append(key, value)
      })

      if (doctorsNote) {
        formData.append('doctorsNote', doctorsNote)
      }

      const response = await fetch(
        `${API_URL}/api/teacher-absence`,
        {
          method: 'POST',
          credentials: 'include',
          body: formData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit your absence report.')
      }

      setAbsenceSuccess(
        data.message || 'Your absence report has been submitted successfully.'
      )

      setAbsenceForm(initialAbsenceForm)
      setDoctorsNote(null)

      if (doctorsNoteInput.current) {
        doctorsNoteInput.current.value = ''
      }

      await fetchAbsenceReports()
    } catch (error) {
      setAbsenceError(error.message)
    } finally {
      setAbsenceSubmitting(false)
    }
  }

  // DOCUMENT GROUPS

  const timetables = documents.filter(
    item => item.category === 'Timetable'
  )

  const lessonPlans = documents.filter(
    item => item.category === 'Lesson Plans'
  )

  const sharedDocuments = documents.filter(
    item => !['Timetable', 'Lesson Plans'].includes(item.category)
  )

  const filteredSharedDocuments = selectedCategory === 'All'
    ? sharedDocuments
    : sharedDocuments.filter(
        item => item.category === selectedCategory
      )

  // ASSIGNMENT SUMMARY

  const uniqueClasses = [
    ...new Set(
      assignments.map(item => `${item.grade} ${item.className}`)
    )
  ]

  const uniqueSubjects = [
    ...new Set(assignments.map(item => item.subject))
  ]

  // DASHBOARD MENU

  const teacherItems = [
    {
      title: 'My Teaching Assignments',
      description: 'View the grades, classes and subjects assigned to you.',
      icon: '📋',
      section: 'assignments',
      status: 'Available'
    },
    {
      title: 'My Classes',
      description: 'See the classes you are responsible for teaching.',
      icon: '🎓',
      section: 'classes',
      status: 'Available'
    },
    {
      title: 'My Marks',
      description: 'Capture and manage learner assessment marks.',
      icon: '📊',
      section: 'marks',
      status: 'Available'
    },
    {
      title: 'My Timetable',
      description: 'View your individually assigned timetable.',
      icon: '📅',
      section: 'timetable',
      status: 'Available'
    },
    {
      title: 'My Lesson Plans',
      description: 'Access lesson plans shared with your assigned grades.',
      icon: '📚',
      section: 'lesson-plans',
      status: 'Available'
    },
    {
      title: 'Shared Documents',
      description: 'Access school policies, notices and learning resources.',
      icon: '📁',
      section: 'documents',
      status: 'Available'
    },
    {
      title: 'Announcements',
      description: 'Read important school announcements.',
      icon: '📢',
      section: 'announcements',
      status: 'Available'
    },
    {
      title: 'Report Absence',
      description: 'Submit and track your absence notifications.',
      icon: '📝',
      section: 'absence',
      status: 'Available'
    },
    {
      title: 'My Account',
      description: 'View your staff account information.',
      icon: '👤',
      section: 'account',
      status: 'Available'
    }
  ]

  // DOCUMENT CARD COMPONENT

  const renderDocumentCards = (items, emptyMessage) => {
    if (documentLoading) {
      return (
        <div className="bg-white rounded-xl p-8 text-center shadow-sm">
          <p className="text-gray-500">Loading documents...</p>
        </div>
      )
    }

    if (items.length === 0) {
      return (
        <div className="bg-white rounded-xl p-8 text-center shadow-sm">
          <div className="text-4xl mb-3">📁</div>

          <h4 className="font-bold text-[#1B2A4A]">
            No documents available
          </h4>

          <p className="text-sm text-gray-500 mt-2">
            {emptyMessage}
          </p>
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map(item => (
          <article
            key={item._id}
            className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
          >
            <div className="flex justify-between items-start gap-3">
              <div className="text-3xl">
                {item.category === 'Timetable'
                  ? '📅'
                  : item.category === 'Lesson Plans'
                  ? '📚'
                  : item.category === 'Policies'
                  ? '📖'
                  : item.category === 'Notices'
                  ? '📢'
                  : '📄'}
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {item.category}
              </span>
            </div>

            <h4 className="mt-4 text-lg font-bold text-[#1B2A4A]">
              {item.title}
            </h4>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              {item.description || 'No description provided.'}
            </p>

            {(item.assignedGrade || item.subject || item.term || item.academicYear) && (
              <div className="mt-4 rounded-lg bg-slate-50 p-3 space-y-1 text-sm text-gray-600">
                {item.assignedGrade && (
                  <p><strong>Grade:</strong> {item.assignedGrade}</p>
                )}

                {item.subject && (
                  <p><strong>Subject:</strong> {item.subject}</p>
                )}

                {item.term && (
                  <p><strong>Term:</strong> {item.term}</p>
                )}

                {item.academicYear && (
                  <p><strong>Academic year:</strong> {item.academicYear}</p>
                )}
              </div>
            )}

            <div className="mt-4 space-y-1 text-xs text-gray-500">
              <p>File: {item.originalName}</p>
              <p>Size: {formatFileSize(item.fileSize)}</p>
              <p>Uploaded: {formatDate(item.createdAt)}</p>
            </div>

            {item.uploadedBy && (
              <p className="mt-2 text-xs text-gray-500">
                Uploaded by {item.uploadedBy.firstName} {item.uploadedBy.lastName}
              </p>
            )}

            <button
              type="button"
              onClick={() => downloadDocument(item)}
              disabled={downloadingId === item._id}
              className="mt-5 w-full rounded-lg bg-[#1B2A4A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#263c66] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloadingId === item._id
                ? 'Downloading...'
                : 'Download Document ↓'}
            </button>
          </article>
        ))}
      </div>
    )
  }

  // LOADING SCREEN

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-gray-600">Loading teacher portal...</p>
      </div>
    )
  }

  if (!staff) return null

  const activeItem = teacherItems.find(
    item => item.section === activeSection
  )

  return (
    <div className="min-h-screen bg-slate-100">

      {/* HEADER */}

      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

          <div>
            <h1 className="text-xl font-bold">
              Masibambane College
            </h1>

            <p className="text-sm text-gray-300">
              Teacher Portal
            </p>
          </div>

          <div className="flex items-center gap-4">
            {activeSection !== 'dashboard' && (
              <button
                type="button"
                onClick={() => openSection('dashboard')}
                className="text-sm text-white hover:text-[#C5A253] transition"
              >
                ← Back to Dashboard
              </button>
            )}

            <button
              onClick={handleLogout}
              className="bg-white text-[#1B2A4A] px-4 py-2 rounded-lg font-semibold hover:bg-gray-200 transition"
            >
              Logout
            </button>
          </div>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* PAGE INTRODUCTION */}

        <div className="mb-8">
          <p className="text-gray-500 text-sm">
            Teacher Portal / {activeSection === 'dashboard'
              ? 'Dashboard'
              : activeItem?.title || 'My Account'}
          </p>

          <h2 className="text-3xl font-bold text-[#1B2A4A] mt-2">
            {activeSection === 'dashboard'
              ? `Welcome, ${staff.firstName}`
              : activeItem?.title || 'My Account'}
          </h2>

          <p className="text-gray-600 mt-2">
            {activeSection === 'dashboard'
              ? 'Access your teaching information and school resources.'
              : activeItem?.description || 'View your teacher account information.'}
          </p>
        </div>

        {/* MAIN DASHBOARD MENU */}

        {activeSection === 'dashboard' && (
          <>
            <div className="mb-8 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-bold text-[#1B2A4A]">
                Your Teaching Overview
              </h3>

              <div className="mt-4 flex flex-wrap gap-2">
                {staff.grades?.length ? (
                  staff.grades.map(grade => (
                    <span
                      key={grade}
                      className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-800"
                    >
                      {grade}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-amber-700">
                    No teaching grades have been assigned to your account yet.
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm text-gray-500">Assignments</p>
                  <p className="text-2xl font-bold text-[#1B2A4A] mt-1">
                    {assignmentLoading ? '...' : assignments.length}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm text-gray-500">My Classes</p>
                  <p className="text-2xl font-bold text-[#1B2A4A] mt-1">
                    {assignmentLoading ? '...' : uniqueClasses.length}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm text-gray-500">My Subjects</p>
                  <p className="text-2xl font-bold text-[#1B2A4A] mt-1">
                    {assignmentLoading ? '...' : uniqueSubjects.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {teacherItems.map(item => (
                <button
                  key={item.section}
                  type="button"
                  onClick={() => openSection(item.section)}
                  className="text-left bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-1 transition"
                >
                  <div className="flex justify-between items-start">
                    <div className="text-3xl mb-4">
                      {item.icon}
                    </div>

                    <span className={`text-xs px-3 py-1 rounded-full ${
                      item.status === 'Available'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#1B2A4A]">
                    {item.title}
                  </h3>

                  <p className="text-gray-500 text-sm mt-2">
                    {item.description}
                  </p>

                  <p className="text-xs mt-4 font-semibold text-[#1B2A4A]">
                    Open section →
                  </p>
                </button>
              ))}
            </div>
          </>
        )}

        {/* MY TEACHING ASSIGNMENTS */}

        {activeSection === 'assignments' && (
          <section>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <div>
                <h3 className="text-xl font-bold text-[#1B2A4A]">
                  My Teaching Assignments
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  These are the grades, classes and subjects assigned to your account.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchAssignments}
                disabled={assignmentLoading}
                className="border border-[#1B2A4A] text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
              >
                {assignmentLoading ? 'Refreshing...' : 'Refresh assignments'}
              </button>
            </div>

            {assignmentError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {assignmentError}

                <button
                  type="button"
                  onClick={fetchAssignments}
                  className="block mt-2 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {assignmentLoading ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                Loading your teaching assignments...
              </div>
            ) : assignments.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                <div className="text-4xl mb-3">📋</div>

                <h4 className="font-bold text-[#1B2A4A]">
                  No teaching assignments yet
                </h4>

                <p className="text-sm text-gray-500 mt-2">
                  Your administrator will add your teaching grades, classes and subjects here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[#1B2A4A] text-sm">
                    <tr>
                      <th className="p-4">Grade</th>
                      <th className="p-4">Class</th>
                      <th className="p-4">Subject</th>
                      <th className="p-4">Academic Year</th>
                    </tr>
                  </thead>

                  <tbody>
                    {assignments.map(item => (
                      <tr
                        key={item._id}
                        className="border-t border-gray-100 text-sm text-gray-700"
                      >
                        <td className="p-4 font-semibold">{item.grade}</td>
                        <td className="p-4">{item.className}</td>
                        <td className="p-4">{item.subject}</td>
                        <td className="p-4">{item.academicYear}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* MY CLASSES */}

        {activeSection === 'classes' && (
          <section>
            {assignmentError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {assignmentError}
              </div>
            )}

            {assignmentLoading ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                Loading your classes...
              </div>
            ) : uniqueClasses.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                <div className="text-4xl mb-3">🎓</div>
                <h4 className="font-bold text-[#1B2A4A]">No classes assigned yet</h4>
                <p className="text-sm text-gray-500 mt-2">
                  Your assigned classes will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {uniqueClasses.map(className => {
                  const classAssignments = assignments.filter(
                    item => `${item.grade} ${item.className}` === className
                  )

                  return (
                    <article
                      key={className}
                      className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                    >
                      <div className="text-3xl mb-4">🎓</div>

                      <h3 className="text-xl font-bold text-[#1B2A4A]">
                        {className}
                      </h3>

                      <p className="text-sm text-gray-500 mt-2">
                        {classAssignments.length} subject assignment(s)
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {classAssignments.map(item => (
                          <span
                            key={item._id}
                            className="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs font-semibold"
                          >
                            {item.subject}
                          </span>
                        ))}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* MY MARKS */}

        {activeSection === 'marks' && (
          <section>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <div>
                <h3 className="text-xl font-bold text-[#1B2A4A]">
                  My Assessments
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  View assessments for the classes and subjects assigned to you.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchTeacherAssessments}
                disabled={assessmentLoading}
                className="border border-[#1B2A4A] text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
              >
                {assessmentLoading ? 'Refreshing...' : 'Refresh assessments'}
              </button>
            </div>

            {assessmentError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {assessmentError}

                <button
                  type="button"
                  onClick={fetchTeacherAssessments}
                  className="block mt-2 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {assessmentLoading ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                <p className="text-gray-500">
                  Loading your assigned assessments...
                </p>
              </div>
            ) : assessments.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm border border-gray-100">
                <div className="text-4xl mb-3">📊</div>

                <h4 className="font-bold text-[#1B2A4A]">
                  No assessments available
                </h4>

                <p className="text-sm text-gray-500 mt-2">
                  Assessments matching your teaching assignments will appear here when they are created by the administration.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {assessments.map(assessment => {
                  const assessmentStatus = assessment.status || 'Unknown'
                  const isAssessmentOpen = assessmentStatus === 'Open'

                  return (
                    <article
                      key={assessment._id}
                      className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <h4 className="text-lg font-bold text-[#1B2A4A]">
                            {assessment.assessmentName ||
                              assessment.title ||
                              assessment.name ||
                              'Assessment'}
                          </h4>

                          <p className="text-sm text-gray-500 mt-1">
                            {assessment.subject || 'Subject not specified'}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                            isAssessmentOpen
                              ? 'bg-green-100 text-green-700'
                              : assessmentStatus === 'Closed'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {assessmentStatus}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Grade</p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {assessment.grade || '—'}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-500">Class</p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {assessment.className || '—'}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-500">Term</p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {assessment.term || '—'}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-500">Academic year</p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {assessment.academicYear || '—'}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-500">Maximum mark</p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {assessment.maximumMark ?? '—'}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-500">Assessment date</p>
                          <p className="font-semibold text-gray-800 mt-1">
                            {assessment.assessmentDate
                              ? formatDate(assessment.assessmentDate)
                              : 'Not specified'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-gray-100 pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/admin/school-management/marks-capture/${assessment._id}`
                            )
                          }
                          className="w-full rounded-lg bg-[#1B2A4A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#263c66]"
                        >
                          {isAssessmentOpen
                            ? 'Capture / Edit Marks →'
                            : 'View Marks →'}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* MY TIMETABLE */}

        {activeSection === 'timetable' && (
          <section>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <div>
                <h3 className="text-xl font-bold text-[#1B2A4A]">
                  My Timetable
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Timetables assigned specifically to your teacher account.
                </p>
              </div>

              <button
                onClick={fetchDocuments}
                disabled={documentLoading}
                className="border border-[#1B2A4A] text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
              >
                Refresh documents
              </button>
            </div>

            {documentError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {documentError}
              </div>
            )}

            {renderDocumentCards(
              timetables,
              'Your personal timetable will appear here when the administration assigns one to you.'
            )}
          </section>
        )}

        {/* MY LESSON PLANS */}

        {activeSection === 'lesson-plans' && (
          <section>
            <div className="mb-5">
              <h3 className="text-xl font-bold text-[#1B2A4A]">
                My Lesson Plans
              </h3>

              <p className="text-sm text-gray-500 mt-1">
                Lesson plans shared with the grades you teach.
              </p>
            </div>

            {documentError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {documentError}
              </div>
            )}

            {renderDocumentCards(
              lessonPlans,
              staff.grades?.length
                ? 'There are currently no lesson plans uploaded for your assigned grades.'
                : 'Your administrator must assign teaching grades to your account before you can access grade lesson plans.'
            )}
          </section>
        )}

        {/* SHARED DOCUMENTS */}

        {activeSection === 'documents' && (
          <section>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <div>
                <h3 className="text-xl font-bold text-[#1B2A4A]">
                  Shared School Documents
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  School policies, notices and general learning resources.
                </p>
              </div>

              <button
                onClick={fetchDocuments}
                disabled={documentLoading}
                className="border border-[#1B2A4A] text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
              >
                {documentLoading ? 'Refreshing...' : 'Refresh documents'}
              </button>
            </div>

            {documentError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {documentError}
              </div>
            )}

            <div className="flex flex-wrap gap-2 mb-6">
              {sharedCategories.map(category => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    selectedCategory === category
                      ? 'bg-[#1B2A4A] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {renderDocumentCards(
              filteredSharedDocuments,
              selectedCategory === 'All'
                ? 'Shared school documents uploaded by the administration will appear here.'
                : `There are currently no documents in the ${selectedCategory} category.`
            )}
          </section>
        )}

        {/* ANNOUNCEMENTS */}

        {activeSection === 'announcements' && (
          <section>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <div>
                <h3 className="text-xl font-bold text-[#1B2A4A]">
                  School Announcements
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Important updates from the school administration.
                </p>
              </div>

              <button
                onClick={fetchAnnouncements}
                disabled={announcementLoading}
                className="border border-[#1B2A4A] text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
              >
                {announcementLoading ? 'Refreshing...' : 'Refresh announcements'}
              </button>
            </div>

            {announcementError && (
              <div className="mb-5 bg-white rounded-xl p-6 border border-red-200">
                <p className="text-red-600">{announcementError}</p>

                <button
                  onClick={fetchAnnouncements}
                  className="mt-3 text-sm font-semibold text-blue-700"
                >
                  Try again
                </button>
              </div>
            )}

            {announcementLoading ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                <p className="text-gray-500">Loading announcements...</p>
              </div>
            ) : announcements.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                <div className="text-4xl mb-3">📢</div>

                <h4 className="font-bold text-[#1B2A4A]">
                  No announcements yet
                </h4>

                <p className="text-sm text-gray-500 mt-2">
                  New school announcements will appear here when published.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {announcements.map(announcement => (
                  <article
                    key={announcement._id}
                    className={`bg-white rounded-xl p-6 shadow-sm border ${
                      announcement.category === 'Urgent'
                        ? 'border-l-4 border-l-red-500'
                        : 'border-gray-100'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-3 mb-4">
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          announcement.category === 'Urgent'
                            ? 'bg-red-100 text-red-700'
                            : announcement.category === 'Academic'
                            ? 'bg-blue-100 text-blue-700'
                            : announcement.category === 'Events'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {announcement.category}
                      </span>

                      <span className="text-xs text-gray-500">
                        {formatDate(announcement.publishDate)}
                      </span>
                    </div>

                    <h4 className="text-lg font-bold text-[#1B2A4A] mb-3">
                      {announcement.title}
                    </h4>

                    <p className="text-gray-600 text-sm leading-7 whitespace-pre-line">
                      {announcement.content}
                    </p>

                    <div className="mt-5 pt-4 border-t border-gray-100 flex justify-between items-center">
                      <span className="text-xs text-gray-400">
                        Masibambane College
                      </span>

                      <span className="text-xs font-semibold text-[#1B2A4A]">
                        {announcement.audience === 'Teachers'
                          ? 'Teachers'
                          : 'Everyone'}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* REPORT ABSENCE */}

        {activeSection === 'absence' && (
          <section>
            <div className="mb-6">
              <h3 className="text-xl font-bold text-[#1B2A4A]">
                Report an Absence
              </h3>

              <p className="text-sm text-gray-500 mt-1">
                Submit your absence notification to the school administration.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">

              {absenceSuccess && (
                <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                  {absenceSuccess}
                </div>
              )}

              {absenceError && (
                <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {absenceError}
                </div>
              )}

              <form onSubmit={handleAbsenceSubmit} className="space-y-6">

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Absence Type *
                  </label>

                  <select
                    name="absenceType"
                    value={absenceForm.absenceType}
                    onChange={handleAbsenceChange}
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1B2A4A] focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Personal Leave">Personal Leave</option>
                    <option value="Family Responsibility">Family Responsibility</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      First Day of Absence *
                    </label>

                    <input
                      type="date"
                      name="startDate"
                      value={absenceForm.startDate}
                      onChange={handleAbsenceChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1B2A4A] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Last Day of Absence *
                    </label>

                    <input
                      type="date"
                      name="endDate"
                      value={absenceForm.endDate}
                      onChange={handleAbsenceChange}
                      min={absenceForm.startDate || undefined}
                      required
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1B2A4A] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Reason for Absence *
                  </label>

                  <textarea
                    name="reason"
                    value={absenceForm.reason}
                    onChange={handleAbsenceChange}
                    required
                    maxLength={1500}
                    rows={4}
                    placeholder="Please explain the reason for your absence..."
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1B2A4A] focus:ring-2 focus:ring-blue-100 resize-y"
                  />

                  <p className="text-xs text-gray-400 mt-1">
                    Maximum 1500 characters.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Additional Notes (Optional)
                  </label>

                  <textarea
                    name="additionalNotes"
                    value={absenceForm.additionalNotes}
                    onChange={handleAbsenceChange}
                    maxLength={1500}
                    rows={3}
                    placeholder="Add any additional information for the administration..."
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1B2A4A] focus:ring-2 focus:ring-blue-100 resize-y"
                  />
                </div>

                {/* DOCTOR'S NOTE */}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Doctor's Note (Optional)
                  </label>

                  <div className="rounded-lg border-2 border-dashed border-gray-300 p-5 bg-slate-50">
                    <input
                      ref={doctorsNoteInput}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={handleDoctorsNoteChange}
                      className="w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#1B2A4A] file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-[#263c66]"
                    />

                    <p className="text-xs text-gray-500 mt-3">
                      Accepted formats: PDF, JPG and PNG. Maximum size: 5MB.
                    </p>

                    {doctorsNote && (
                      <div className="mt-3 text-sm text-green-700">
                        <p className="font-semibold">
                          Selected: {doctorsNote.name}
                        </p>

                        <p>{formatFileSize(doctorsNote.size)}</p>

                        <button
                          type="button"
                          onClick={() => {
                            setDoctorsNote(null)
                            setNoteError('')

                            if (doctorsNoteInput.current) {
                              doctorsNoteInput.current.value = ''
                            }
                          }}
                          className="mt-2 text-red-600 font-semibold hover:underline"
                        >
                          Remove attachment
                        </button>
                      </div>
                    )}

                    {noteError && (
                      <p className="mt-3 text-sm text-red-600">
                        {noteError}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={absenceSubmitting}
                  className="w-full md:w-auto rounded-lg bg-[#1B2A4A] px-8 py-3 font-semibold text-white transition hover:bg-[#263c66] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {absenceSubmitting
                    ? 'Submitting Report...'
                    : 'Submit Absence Report'}
                </button>

              </form>
            </div>

            {/* PREVIOUS ABSENCE REPORTS */}

            <div className="mt-10">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                <div>
                  <h4 className="text-xl font-bold text-[#1B2A4A]">
                    My Absence Reports
                  </h4>

                  <p className="text-sm text-gray-500 mt-1">
                    View the reports you have previously submitted.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={fetchAbsenceReports}
                  disabled={absenceLoading}
                  className="border border-[#1B2A4A] text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
                >
                  {absenceLoading ? 'Refreshing...' : 'Refresh reports'}
                </button>
              </div>

              {absenceLoading ? (
                <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                  Loading your absence reports...
                </div>
              ) : absenceReports.length === 0 ? (
                <div className="bg-white rounded-xl p-8 text-center shadow-sm">
                  <div className="text-4xl mb-3">📝</div>

                  <h5 className="font-bold text-[#1B2A4A]">
                    No absence reports yet
                  </h5>

                  <p className="text-sm text-gray-500 mt-2">
                    Your submitted absence reports will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {absenceReports.map(report => (
                    <article
                      key={report._id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm p-6"
                    >
                      <div className="flex flex-wrap justify-between items-start gap-3">
                        <div>
                          <h5 className="font-bold text-[#1B2A4A]">
                            {report.absenceType}
                          </h5>

                          <p className="text-sm text-gray-500 mt-1">
                            {formatDate(report.startDate)} – {formatDate(report.endDate)}
                          </p>
                        </div>

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(report.status)}`}>
                          {report.status}
                        </span>
                      </div>

                      <div className="mt-4 text-sm text-gray-600 space-y-2">
                        <p>
                          <strong>Reason:</strong> {report.reason}
                        </p>

                        {report.additionalNotes && (
                          <p>
                            <strong>Additional notes:</strong> {report.additionalNotes}
                          </p>
                        )}

                        <p className="text-xs text-gray-400">
                          Submitted: {formatDate(report.createdAt)}
                        </p>
                      </div>

                      {report.doctorsNote?.originalName && (
                        <div className="mt-4 border-t border-gray-100 pt-4">
                          <p className="text-sm text-gray-600 mb-2">
                            <strong>Attached doctor's note:</strong> {report.doctorsNote.originalName}
                          </p>

                          <button
                            type="button"
                            onClick={() => downloadDoctorsNote(report)}
                            disabled={downloadingNoteId === report._id}
                            className="text-sm font-semibold text-blue-700 hover:underline disabled:opacity-50"
                          >
                            {downloadingNoteId === report._id
                              ? "Downloading doctor's note..."
                              : "📎 Download doctor's note"}
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* MY ACCOUNT */}

        {activeSection === 'account' && (
          <section className="bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-100">
            <div className="text-4xl mb-4">👤</div>

            <h3 className="text-xl font-bold text-[#1B2A4A]">
              My Account Information
            </h3>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-gray-500">First Name</p>
                <p className="font-semibold text-[#1B2A4A] mt-1">
                  {staff.firstName}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-gray-500">Last Name</p>
                <p className="font-semibold text-[#1B2A4A] mt-1">
                  {staff.lastName}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-gray-500">Email Address</p>
                <p className="font-semibold text-[#1B2A4A] mt-1">
                  {staff.email}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-gray-500">Role</p>
                <p className="font-semibold text-[#1B2A4A] mt-1">
                  Teacher
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-4 md:col-span-2">
                <p className="text-gray-500">Teaching Grades</p>
                <p className="font-semibold text-[#1B2A4A] mt-1">
                  {staff.grades?.length
                    ? staff.grades.join(', ')
                    : 'Not assigned'}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* BACK TO DASHBOARD */}

        {activeSection !== 'dashboard' && (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => openSection('dashboard')}
              className="rounded-lg border border-[#1B2A4A] px-5 py-3 text-sm font-semibold text-[#1B2A4A] hover:bg-slate-200 transition"
            >
              ← Back to Dashboard
            </button>
          </div>
        )}

      </main>
    </div>
  )
}

export default TeacherDashboard
