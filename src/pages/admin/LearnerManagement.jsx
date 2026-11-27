
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as XLSX from 'xlsx'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const grades = [
  'Grade R', 'Grade 1', 'Grade 2', 'Grade 3',
  'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7',
  'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'
]

const emptyForm = {
  admissionNumber: '',
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'Male',
  grade: 'Grade R',
  className: '',
  parentGuardian: {
    name: '',
    relationship: '',
    phone: '',
    email: ''
  }
}

// Convert dates from Excel, JavaScript or text into YYYY-MM-DD.
const normaliseDate = value => {
  if (value === null || value === undefined || value === '') return ''

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''
    return value.toISOString().slice(0, 10)
  }

  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value)

    if (!date) return ''

    return [
      String(date.y).padStart(4, '0'),
      String(date.m).padStart(2, '0'),
      String(date.d).padStart(2, '0')
    ].join('-')
  }

  const text = String(value).trim()
  if (!text) return ''

  // ISO date or ISO date-time.
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/)

  if (isoMatch) {
    const [, year, month, day] = isoMatch
    const date = new Date(Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day)
    ))

    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) return ''

    return `${year}-${month}-${day}`
  }

  // South African date formats: DD/MM/YYYY or DD-MM-YYYY.
  const localMatch = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)

  if (localMatch) {
    const [, day, month, year] = localMatch

    const date = new Date(Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day)
    ))

    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) return ''

    return [
      year,
      String(month).padStart(2, '0'),
      String(day).padStart(2, '0')
    ].join('-')
  }

  return ''
}

function LearnerManagement() {
  const [learners, setLearners] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [showBulkImport, setShowBulkImport] = useState(false)
  const [bulkFile, setBulkFile] = useState(null)
  const [bulkPreview, setBulkPreview] = useState(null)
  const [bulkLoading, setBulkLoading] = useState(false)
  const [bulkError, setBulkError] = useState('')
  const [bulkSuccess, setBulkSuccess] = useState('')

  const fetchLearners = async () => {
    try {
      setLoading(true)
      setError('')

      const params = new URLSearchParams()

      if (search.trim()) params.append('search', search.trim())
      if (gradeFilter) params.append('grade', gradeFilter)
      if (classFilter.trim()) params.append('className', classFilter.trim())
      if (statusFilter) params.append('status', statusFilter)

      const response = await fetch(
        `${API_URL}/api/learners?${params.toString()}`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load learner records.')
      }

      setLearners(Array.isArray(data) ? data : data.learners || [])
    } catch (err) {
      setError(err.message || 'Something went wrong while loading learners.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLearners()
  }, [search, gradeFilter, classFilter, statusFilter])

  const updateField = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value
    }))
  }

  const updateGuardian = (field, value) => {
    setForm(previous => ({
      ...previous,
      parentGuardian: {
        ...previous.parentGuardian,
        [field]: value
      }
    }))
  }

  const openAddForm = () => {
    setForm({
      ...emptyForm,
      parentGuardian: { ...emptyForm.parentGuardian }
    })
    setEditingId(null)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = learner => {
    setForm({
      admissionNumber: learner.admissionNumber || '',
      firstName: learner.firstName || '',
      lastName: learner.lastName || '',
      dateOfBirth: normaliseDate(learner.dateOfBirth),
      gender: learner.gender || 'Male',
      grade: learner.grade || 'Grade R',
      className: learner.className || '',
      parentGuardian: {
        name: learner.parentGuardian?.name || '',
        relationship: learner.parentGuardian?.relationship || '',
        phone: learner.parentGuardian?.phone || '',
        email: learner.parentGuardian?.email || ''
      }
    })

    setEditingId(learner._id)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const handleSubmit = async event => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const url = editingId
        ? `${API_URL}/api/learners/${editingId}`
        : `${API_URL}/api/learners`

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not save learner information.')
      }

      const wasEditing = Boolean(editingId)

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      setSuccess(
        wasEditing
          ? 'Learner information updated successfully.'
          : 'Learner registered successfully.'
      )

      await fetchLearners()
    } catch (err) {
      setError(err.message || 'Something went wrong while saving.')
    } finally {
      setSaving(false)
    }
  }

  // Permanently delete a learner after confirmation.
  const deleteLearner = async learner => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${learner.firstName} ${learner.lastName} (${learner.admissionNumber})?\n\nThis action cannot be undone.`
    )

    if (!confirmed) return

    try {
      setDeletingId(learner._id)
      setError('')
      setSuccess('')

      const response = await fetch(
        `${API_URL}/api/learners/${learner._id}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete learner.')
      }

      setSuccess(
        `${learner.firstName} ${learner.lastName} was deleted successfully.`
      )

      await fetchLearners()
    } catch (err) {
      setError(err.message || 'Could not delete learner.')
    } finally {
      setDeletingId(null)
    }
  }

  const updateStatus = async (learner, status) => {
    if (learner.status === status) return

    try {
      setError('')
      setSuccess('')

      const response = await fetch(
        `${API_URL}/api/learners/${learner._id}/status`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update learner status.')
      }

      setSuccess('Learner status updated successfully.')
      await fetchLearners()
    } catch (err) {
      setError(err.message || 'Could not update learner status.')
    }
  }

  const downloadTemplate = () => {
    const templateData = [
      {
        AdmissionNumber: 'MC2026001',
        FirstName: 'Thabo',
        LastName: 'Mokoena',
        DateOfBirth: '2015-03-12',
        Gender: 'Male',
        Grade: 'Grade 5',
        ClassName: '5A',
        GuardianName: 'Parent Name',
        Relationship: 'Mother',
        GuardianPhone: '0821234567',
        GuardianEmail: 'parent@example.com'
      }
    ]

    const worksheet = XLSX.utils.json_to_sheet(templateData)

    worksheet['!cols'] = [
      { wch: 18 }, { wch: 18 }, { wch: 18 },
      { wch: 16 }, { wch: 12 }, { wch: 14 },
      { wch: 14 }, { wch: 22 }, { wch: 16 },
      { wch: 18 }, { wch: 28 }
    ]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Learners')

    XLSX.writeFile(workbook, 'Masibambane_Learner_Import_Template.xlsx')
  }

  const openBulkImport = () => {
    setBulkFile(null)
    setBulkPreview(null)
    setBulkError('')
    setBulkSuccess('')
    setError('')
    setSuccess('')
    setShowBulkImport(true)
  }

  const handleBulkFileChange = event => {
    const file = event.target.files?.[0]

    setBulkFile(file || null)
    setBulkPreview(null)
    setBulkError('')
    setBulkSuccess('')
  }

  const previewBulkImport = async () => {
    if (!bulkFile) {
      setBulkError('Please select an Excel or CSV file first.')
      return
    }

    try {
      setBulkLoading(true)
      setBulkError('')
      setBulkSuccess('')
      setBulkPreview(null)

      const formData = new FormData()
      formData.append('file', bulkFile)

      const response = await fetch(
        `${API_URL}/api/learners/bulk-preview`,
        {
          method: 'POST',
          credentials: 'include',
          body: formData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not process the spreadsheet.')
      }

      // Normalise every date returned by the preview endpoint.
      const normalisedRows = (data.rows || []).map(row => ({
        ...row,
        learner: {
          ...row.learner,
          dateOfBirth: normaliseDate(row.learner?.dateOfBirth)
        }
      }))

      setBulkPreview({
        ...data,
        rows: normalisedRows
      })
    } catch (err) {
      setBulkError(err.message || 'Could not preview the spreadsheet.')
    } finally {
      setBulkLoading(false)
    }
  }

  const getRowErrors = row => {
    const learner = row.learner || {}
    const errors = [...(row.errors || [])]

    const editableErrors = [
      'Invalid grade',
      'Grade is required',
      'Class is required'
    ]

    const remainingErrors = errors.filter(
      item => !editableErrors.includes(item)
    )

    if (!learner.dateOfBirth || !normaliseDate(learner.dateOfBirth)) {
      remainingErrors.push('A valid date of birth is required.')
    }

    if (!grades.includes(learner.grade)) {
      remainingErrors.push('Invalid grade')
    }

    if (!String(learner.className || '').trim()) {
      remainingErrors.push('Class is required')
    }

    return [...new Set(remainingErrors)]
  }

  const updatePreviewLearner = (rowIndex, field, value) => {
    setBulkPreview(previous => {
      if (!previous) return previous

      const rows = previous.rows.map((row, index) => {
        if (index !== rowIndex) return row

        return {
          ...row,
          learner: {
            ...row.learner,
            [field]: value
          }
        }
      })

      const validCount = rows.filter(
        row => getRowErrors(row).length === 0
      ).length

      return {
        ...previous,
        rows,
        validCount,
        invalidCount: rows.length - validCount
      }
    })
  }

  const confirmBulkImport = async () => {
    if (!bulkPreview) return

    const validLearners = bulkPreview.rows
      .filter(row => getRowErrors(row).length === 0)
      .map(row => ({
        ...row.learner,
        dateOfBirth: normaliseDate(row.learner.dateOfBirth)
      }))

    if (validLearners.length === 0) {
      const errorMessage = 'There are no valid learner records to import.'
      setBulkError(errorMessage)
      window.alert(errorMessage)
      return
    }

    const confirmed = window.confirm(
      `You are about to import ${validLearners.length} learners. Continue?`
    )

    if (!confirmed) return

    try {
      setBulkLoading(true)
      setBulkError('')
      setBulkSuccess('')

      const response = await fetch(
        `${API_URL}/api/learners/bulk-import`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            learners: validLearners
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        const details = Array.isArray(data.errors)
          ? data.errors.map(item =>
              typeof item === 'string' ? item : JSON.stringify(item)
            ).join('\n')
          : ''

        const duplicateDetails = Array.isArray(data.duplicates)
          ? `\nDuplicate admission numbers: ${data.duplicates.join(', ')}`
          : ''

        throw new Error(
          `${data.message || 'Could not import learners.'}${details ? `\n${details}` : ''}${duplicateDetails}`
        )
      }

      const successMessage =
        `${data.importedCount} learners imported successfully.`

      setBulkSuccess(successMessage)
      window.alert(successMessage)

      await fetchLearners()

      setBulkPreview(null)
      setBulkFile(null)
    } catch (err) {
      const errorMessage = err.message || 'The learner import failed.'

      setBulkError(errorMessage)
      window.alert(`Import failed:\n${errorMessage}`)
    } finally {
      setBulkLoading(false)
    }
  }

  const activeCount = learners.filter(
    learner => learner.status === 'Active'
  ).length

  const validPreviewCount = bulkPreview
    ? bulkPreview.rows.filter(
        row => getRowErrors(row).length === 0
      ).length
    : 0

  const invalidPreviewCount = bulkPreview
    ? bulkPreview.rows.length - validPreviewCount
    : 0

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700'

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-6">
          <Link
            to="/admin/school-management"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            ← School Management
          </Link>

          <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Learner Management
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Register learners and manage their school records.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={openBulkImport}
                className="rounded-lg border border-blue-700 bg-white px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                Upload Learner Register
              </button>

              <button
                type="button"
                onClick={openAddForm}
                className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
              >
                + Register Learner
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Learners</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {learners.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Active Learners</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Other Records</p>
            <p className="mt-2 text-3xl font-bold text-gray-700">
              {learners.length - activeCount}
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold text-gray-900">
            Search and Filter Learners
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search name or admission number"
              className={inputClass}
            />

            <select
              value={gradeFilter}
              onChange={event => setGradeFilter(event.target.value)}
              className={inputClass}
            >
              <option value="">All Grades</option>
              {grades.map(grade => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>

            <input
              type="text"
              value={classFilter}
              onChange={event => setClassFilter(event.target.value)}
              placeholder="Filter by class e.g. 5A"
              className={inputClass}
            />

            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className={inputClass}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Transferred">Transferred</option>
              <option value="Withdrawn">Withdrawn</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Learner Records</h2>
            <p className="mt-1 text-xs text-gray-500">
              Learner personal information is restricted to authorised staff.
            </p>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading learner records...
            </div>
          ) : learners.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-medium text-gray-700">
                No learner records found.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Register a learner or change your search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Admission Number</th>
                    <th className="px-5 py-4">Learner Name</th>
                    <th className="px-5 py-4">Grade</th>
                    <th className="px-5 py-4">Class</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {learners.map(learner => (
                    <tr key={learner._id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-medium text-gray-700">
                        {learner.admissionNumber}
                      </td>
                      <td className="px-5 py-4 font-medium text-gray-900">
                        {learner.firstName} {learner.lastName}
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {learner.grade}
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {learner.className}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          learner.status === 'Active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {learner.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditForm(learner)}
                            disabled={deletingId === learner._id}
                            className="font-medium text-blue-700 hover:underline disabled:opacity-50"
                          >
                            Edit
                          </button>

                          <select
                            aria-label={`Change status for ${learner.firstName} ${learner.lastName}`}
                            value={learner.status}
                            onChange={event =>
                              updateStatus(learner, event.target.value)
                            }
                            disabled={deletingId === learner._id}
                            className="rounded-md border border-gray-300 px-2 py-1 text-xs"
                          >
                            <option value="Active">Active</option>
                            <option value="Transferred">Transferred</option>
                            <option value="Withdrawn">Withdrawn</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => deleteLearner(learner)}
                            disabled={deletingId === learner._id}
                            className="font-medium text-red-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === learner._id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-8 w-full max-w-3xl rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {editingId ? 'Edit Learner' : 'Register New Learner'}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Enter the learner's details below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-2xl text-gray-400 hover:text-gray-700"
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 p-6">
                <div>
                  <h3 className="mb-3 font-semibold text-gray-800">
                    Learner Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Admission Number *</label>
                      <input
                        required
                        value={form.admissionNumber}
                        onChange={event => updateField('admissionNumber', event.target.value)}
                        className={inputClass}
                        placeholder="e.g. MC2026001"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Date of Birth *</label>
                      <input
                        required
                        type="date"
                        value={form.dateOfBirth}
                        onChange={event => updateField('dateOfBirth', event.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>First Name *</label>
                      <input
                        required
                        value={form.firstName}
                        onChange={event => updateField('firstName', event.target.value)}
                        className={inputClass}
                        placeholder="First name"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Last Name *</label>
                      <input
                        required
                        value={form.lastName}
                        onChange={event => updateField('lastName', event.target.value)}
                        className={inputClass}
                        placeholder="Last name"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Gender *</label>
                      <select
                        required
                        value={form.gender}
                        onChange={event => updateField('gender', event.target.value)}
                        className={inputClass}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Grade *</label>
                      <select
                        required
                        value={form.grade}
                        onChange={event => updateField('grade', event.target.value)}
                        className={inputClass}
                      >
                        {grades.map(grade => (
                          <option key={grade} value={grade}>{grade}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Class *</label>
                      <input
                        required
                        value={form.className}
                        onChange={event => updateField('className', event.target.value)}
                        className={inputClass}
                        placeholder="e.g. 5A"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Enter the class name, for example 5A or 5B.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-5">
                  <h3 className="mb-3 font-semibold text-gray-800">
                    Parent / Guardian Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Parent / Guardian Name</label>
                      <input
                        value={form.parentGuardian.name}
                        onChange={event => updateGuardian('name', event.target.value)}
                        className={inputClass}
                        placeholder="Full name"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Relationship</label>
                      <input
                        value={form.parentGuardian.relationship}
                        onChange={event => updateGuardian('relationship', event.target.value)}
                        className={inputClass}
                        placeholder="e.g. Mother, Father, Guardian"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Contact Number</label>
                      <input
                        type="tel"
                        value={form.parentGuardian.phone}
                        onChange={event => updateGuardian('phone', event.target.value)}
                        className={inputClass}
                        placeholder="Contact number"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Email Address</label>
                      <input
                        type="email"
                        value={form.parentGuardian.email}
                        onChange={event => updateGuardian('email', event.target.value)}
                        className={inputClass}
                        placeholder="Email address"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving
                      ? 'Saving...'
                      : editingId
                        ? 'Update Learner'
                        : 'Register Learner'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showBulkImport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-6">
            <div className="my-6 w-full max-w-6xl rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Bulk Import Learners
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Upload and review your existing school learner register.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowBulkImport(false)}
                  className="text-2xl text-gray-400 hover:text-gray-700"
                  aria-label="Close bulk import"
                >
                  ×
                </button>
              </div>

              <div className="space-y-5 p-5 sm:p-6">
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <h3 className="font-semibold text-blue-900">
                    Before uploading
                  </h3>
                  <p className="mt-1 text-sm text-blue-800">
                    Download the template and copy your learner information into
                    the matching columns. Keep the column headings unchanged.
                    Delete the example learner row before adding your own records.
                    Dates should preferably use YYYY-MM-DD format.
                  </p>

                  <button
                    type="button"
                    onClick={downloadTemplate}
                    className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    Download Excel Template
                  </button>
                </div>

                <div>
                  <label className={labelClass}>
                    Select Excel or CSV learner register
                  </label>

                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleBulkFileChange}
                    className="block w-full rounded-lg border border-gray-300 p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:font-semibold file:text-gray-700"
                  />

                  <p className="mt-2 text-xs text-gray-500">
                    Maximum file size: 5 MB. Maximum rows: 2,500.
                    Supported formats: XLSX, XLS and CSV.
                  </p>

                  {bulkFile && (
                    <p className="mt-2 text-sm font-medium text-gray-700">
                      Selected file: {bulkFile.name}
                    </p>
                  )}
                </div>

                {bulkError && (
                  <div className="whitespace-pre-line rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {bulkError}
                  </div>
                )}

                {bulkSuccess && (
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    {bulkSuccess}
                  </div>
                )}

                <button
                  type="button"
                  onClick={previewBulkImport}
                  disabled={!bulkFile || bulkLoading}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {bulkLoading ? 'Processing...' : 'Upload and Preview'}
                </button>

                {bulkPreview && (
                  <div className="space-y-4 border-t border-gray-200 pt-5">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        Import Preview
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Review all records before importing. Scroll through the
                        table to see every learner. You can change grades and
                        classes before confirming.
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-gray-200 p-4">
                        <p className="text-xs text-gray-500">Total Rows</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900">
                          {bulkPreview.rows.length}
                        </p>
                      </div>

                      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                        <p className="text-xs text-green-700">Valid Records</p>
                        <p className="mt-1 text-2xl font-bold text-green-800">
                          {validPreviewCount}
                        </p>
                      </div>

                      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                        <p className="text-xs text-red-700">Needs Attention</p>
                        <p className="mt-1 text-2xl font-bold text-red-800">
                          {invalidPreviewCount}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>
                        Showing {bulkPreview.rows.length} learner records
                      </span>
                      <span>
                        Scroll inside the table to view all records
                      </span>
                    </div>

                    <div className="max-h-[55vh] overflow-auto rounded-lg border border-gray-300">
                      <table className="w-full min-w-[1150px] text-left text-sm">
                        <thead className="sticky top-0 z-10 bg-gray-100 text-xs uppercase text-gray-600 shadow-sm">
                          <tr>
                            <th className="whitespace-nowrap px-3 py-3">Excel Row</th>
                            <th className="whitespace-nowrap px-3 py-3">Admission No.</th>
                            <th className="whitespace-nowrap px-3 py-3">Learner</th>
                            <th className="whitespace-nowrap px-3 py-3">Date of Birth</th>
                            <th className="whitespace-nowrap px-3 py-3">Grade</th>
                            <th className="whitespace-nowrap px-3 py-3">Class</th>
                            <th className="whitespace-nowrap px-3 py-3">Validation</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                          {bulkPreview.rows.map((row, index) => {
                            const rowErrors = getRowErrors(row)
                            const valid = rowErrors.length === 0

                            return (
                              <tr
                                key={`${row.rowNumber}-${index}`}
                                className={valid ? 'bg-white' : 'bg-red-50/50'}
                              >
                                <td className="whitespace-nowrap px-3 py-3 text-gray-500">
                                  {row.rowNumber}
                                </td>

                                <td className="whitespace-nowrap px-3 py-3 font-medium text-gray-700">
                                  {row.learner.admissionNumber}
                                </td>

                                <td className="whitespace-nowrap px-3 py-3 text-gray-800">
                                  {row.learner.firstName} {row.learner.lastName}
                                </td>

                                <td className="whitespace-nowrap px-3 py-3 text-gray-700">
                                  {row.learner.dateOfBirth || 'Missing / invalid'}
                                </td>

                                <td className="px-3 py-3">
                                  <select
                                    value={row.learner.grade || ''}
                                    onChange={event =>
                                      updatePreviewLearner(index, 'grade', event.target.value)
                                    }
                                    className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm"
                                  >
                                    <option value="">Select grade</option>
                                    {grades.map(grade => (
                                      <option key={grade} value={grade}>
                                        {grade}
                                      </option>
                                    ))}
                                  </select>
                                </td>

                                <td className="px-3 py-3">
                                  <input
                                    value={row.learner.className || ''}
                                    onChange={event =>
                                      updatePreviewLearner(index, 'className', event.target.value)
                                    }
                                    placeholder="e.g. 5A"
                                    className="w-24 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                                  />
                                </td>

                                <td className="px-3 py-3">
                                  {valid ? (
                                    <span className="font-medium text-green-700">
                                      Ready to import
                                    </span>
                                  ) : (
                                    <div className="space-y-1">
                                      <span className="font-medium text-red-700">
                                        Needs attention
                                      </span>

                                      {rowErrors.map((message, errorIndex) => (
                                        <p
                                          key={errorIndex}
                                          className="text-xs text-red-600"
                                        >
                                          {message}
                                        </p>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {invalidPreviewCount > 0 && (
                      <p className="text-xs text-gray-500">
                        Records with errors will be skipped. Correct the grade
                        or class where possible. Other validation errors must
                        be corrected in the spreadsheet before uploading again.
                      </p>
                    )}

                    <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setBulkPreview(null)
                          setBulkFile(null)
                          setBulkError('')
                        }}
                        className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Choose Another File
                      </button>

                      <button
                        type="button"
                        onClick={confirmBulkImport}
                        disabled={bulkLoading || validPreviewCount === 0}
                        className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {bulkLoading
                          ? 'Importing...'
                          : `Confirm Import (${validPreviewCount} learners)`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default LearnerManagement
