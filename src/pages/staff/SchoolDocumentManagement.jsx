
import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const grades = [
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

const sharedCategories = [
  'Learning Resources',
  'Policies',
  'Notices',
  'Other'
]

const modes = [
  { value: 'Timetable', label: 'Timetables' },
  { value: 'Lesson Plans', label: 'Lesson Plans' },
  { value: 'Shared', label: 'Shared Documents' }
]

function SchoolDocumentManagement() {
  const [documents, setDocuments] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [mode, setMode] = useState('Timetable')

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Timetable',
    assignedTeacher: '',
    assignedGrade: '',
    subject: '',
    term: '',
    academicYear: new Date().getFullYear(),
    document: null
  })

  const fetchDocuments = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        `${API_URL}/api/school-documents`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load documents.')
      }

      setDocuments(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchTeachers = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/staff/all`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load teacher accounts.')
      }

      setTeachers(
        (data.staff || []).filter(
          staff => staff.role === 'teacher' && staff.isActive
        )
      )
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    fetchDocuments()
    fetchTeachers()
  }, [])

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: mode === 'Timetable'
        ? 'Timetable'
        : mode === 'Lesson Plans'
          ? 'Lesson Plans'
          : 'Other',
      assignedTeacher: '',
      assignedGrade: '',
      subject: '',
      term: '',
      academicYear: new Date().getFullYear(),
      document: null
    })

    setEditingId(null)

    const fileInput = document.getElementById('school-document-file')

    if (fileInput) {
      fileInput.value = ''
    }
  }

  const changeMode = selectedMode => {
    if (editingId) {
      resetForm()
    }

    setMode(selectedMode)
    setMessage('')
    setError('')

    setFormData(previous => ({
      ...previous,
      category: selectedMode === 'Timetable'
        ? 'Timetable'
        : selectedMode === 'Lesson Plans'
          ? 'Lesson Plans'
          : 'Other',
      assignedTeacher: '',
      assignedGrade: '',
      subject: '',
      term: '',
      document: null
    }))
  }

  const handleChange = event => {
    const { name, value, files } = event.target

    setFormData(previous => ({
      ...previous,
      [name]: files ? files[0] : value
    }))
  }

  const handleSubmit = async event => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    try {
      if (mode === 'Timetable' && !formData.assignedTeacher) {
        throw new Error('Please select the teacher for this timetable.')
      }

      if (mode === 'Lesson Plans' && !formData.assignedGrade) {
        throw new Error('Please select the grade for these lesson plans.')
      }

      const payload = new FormData()

      payload.append('title', formData.title)
      payload.append('description', formData.description)
      payload.append('category', formData.category)

      if (mode === 'Timetable') {
        payload.append('assignmentType', 'Individual')
        payload.append('assignedTeacher', formData.assignedTeacher)
      } else if (mode === 'Lesson Plans') {
        payload.append('assignmentType', 'Grade')
        payload.append('assignedGrade', formData.assignedGrade)
      } else {
        payload.append('assignmentType', 'All Teachers')
      }

      if (formData.subject) {
        payload.append('subject', formData.subject)
      }

      if (formData.term) {
        payload.append('term', formData.term)
      }

      if (formData.academicYear) {
        payload.append('academicYear', formData.academicYear)
      }

      if (formData.document) {
        payload.append('document', formData.document)
      }

      const url = editingId
        ? `${API_URL}/api/school-documents/${editingId}`
        : `${API_URL}/api/school-documents`

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        credentials: 'include',
        body: payload
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save document.')
      }

      setMessage(data.message || 'Document saved successfully.')
      resetForm()
      await fetchDocuments()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const editDocument = documentItem => {
    const selectedMode =
      documentItem.category === 'Timetable'
        ? 'Timetable'
        : documentItem.category === 'Lesson Plans'
          ? 'Lesson Plans'
          : 'Shared'

    setMode(selectedMode)
    setEditingId(documentItem._id)

    setFormData({
      title: documentItem.title || '',
      description: documentItem.description || '',
      category: documentItem.category,
      assignedTeacher:
        documentItem.assignedTeacher?._id ||
        documentItem.assignedTeacher ||
        '',
      assignedGrade: documentItem.assignedGrade || '',
      subject: documentItem.subject || '',
      term: documentItem.term || '',
      academicYear: documentItem.academicYear || '',
      document: null
    })

    setMessage('')
    setError('')

    document.getElementById('document-form')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  const updateStatus = async (documentId, status) => {
    const action = status === 'Archived' ? 'archive' : 'restore'

    if (!window.confirm(`Are you sure you want to ${action} this document?`)) {
      return
    }

    try {
      setError('')
      setMessage('')

      const payload = new FormData()
      payload.append('status', status)

      const response = await fetch(
        `${API_URL}/api/school-documents/${documentId}`,
        {
          method: 'PATCH',
          credentials: 'include',
          body: payload
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update document.')
      }

      setMessage(data.message)
      await fetchDocuments()
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteDocument = async documentId => {
    if (!window.confirm(
      'Permanently delete this document? This action cannot be undone.'
    )) {
      return
    }

    try {
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/school-documents/${documentId}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete document.')
      }

      setMessage(data.message)

      if (editingId === documentId) {
        resetForm()
      }

      await fetchDocuments()
    } catch (err) {
      setError(err.message)
    }
  }

  const downloadDocument = async documentItem => {
    try {
      setError('')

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
      link.download = documentItem.originalName
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(fileUrl)
    } catch (err) {
      setError(err.message)
    }
  }

  const formatFileSize = bytes => {
    if (!bytes) return '0 KB'

    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const formatDate = date => {
    return new Date(date).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const getAssignmentLabel = item => {
    if (item.category === 'Timetable') {
      if (item.assignedTeacher) {
        return `Assigned to ${item.assignedTeacher.firstName || ''} ${item.assignedTeacher.lastName || ''}`.trim()
      }

      return 'Individual teacher assignment'
    }

    if (item.category === 'Lesson Plans') {
      return `Shared with ${item.assignedGrade || 'selected grade'} teachers`
    }

    return 'Shared with all teachers'
  }

  const activeDocuments = documents.filter(
    item => item.status === 'Active'
  )

  const archivedDocuments = documents.filter(
    item => item.status === 'Archived'
  )

  const displayedDocuments = documents.filter(item => {
    if (mode === 'Timetable') return item.category === 'Timetable'
    if (mode === 'Lesson Plans') return item.category === 'Lesson Plans'

    return !['Timetable', 'Lesson Plans'].includes(item.category)
  })

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        <div>

           <div className='flex justify-between'>
             <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            School Administration
          </p>

          <a
  href="/admin/dashboard"
  className="text-sm font-semibold text-blue-700 hover:underline"
>
  ← Back to Dashboard
</a>
           </div>

         

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            School Documents
          </h1>

      

          <p className="mt-2 text-sm text-slate-600">
            Manage teacher timetables, grade lesson plans and shared school documents.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Documents</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {documents.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Active Documents</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {activeDocuments.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Archived Documents</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {archivedDocuments.length}
            </p>
          </div>
        </div>

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          {modes.map(item => (
            <button
              key={item.value}
              type="button"
              onClick={() => changeMode(item.value)}
              className={`rounded-xl border p-4 text-left transition ${
                mode === item.value
                  ? 'border-blue-700 bg-blue-50 ring-2 ring-blue-100'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <p className={`font-bold ${
                mode === item.value ? 'text-blue-800' : 'text-slate-800'
              }`}>
                {item.label}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {item.value === 'Timetable'
                  ? 'Assign a timetable to one specific teacher.'
                  : item.value === 'Lesson Plans'
                    ? 'Share lesson plans with teachers assigned to a grade.'
                    : 'Share general documents with all teachers.'}
              </p>
            </button>
          ))}
        </div>

        <section
          id="document-form"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              {editingId ? 'Edit Document' : `Upload ${modes.find(item => item.value === mode)?.label}`}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {mode === 'Timetable'
                ? 'This timetable will only be visible to the selected teacher.'
                : mode === 'Lesson Plans'
                  ? 'Every teacher assigned to the selected grade will be able to access these lesson plans.'
                  : 'This document will be available to all active teachers.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Document Title *
                </label>

                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder={
                    mode === 'Timetable'
                      ? 'e.g. Teacher Test Timetable'
                      : mode === 'Lesson Plans'
                        ? 'e.g. Grade 6 Mathematics Lesson Plans'
                        : 'e.g. School Policy Document'
                  }
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {mode === 'Shared' ? (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Document Category *
                  </label>

                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    {sharedCategories.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              ) : mode === 'Timetable' ? (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Assign to Teacher *
                  </label>

                  <select
                    name="assignedTeacher"
                    value={formData.assignedTeacher}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select a teacher</option>

                    {teachers.map(teacher => (
                      <option key={teacher._id} value={teacher._id}>
                        {teacher.firstName} {teacher.lastName} ({teacher.email})
                      </option>
                    ))}
                  </select>

                  {teachers.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      No active teachers were loaded. Check that you have permission to view staff accounts.
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Assign to Grade *
                  </label>

                  <select
                    name="assignedGrade"
                    value={formData.assignedGrade}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select a grade</option>

                    {grades.map(grade => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {mode !== 'Shared' && (
              <div className="grid gap-5 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Subject
                  </label>

                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    maxLength={100}
                    placeholder="e.g. Mathematics"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Term
                  </label>

                  <select
                    name="term"
                    value={formData.term}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select term</option>
                    <option value="Term 1">Term 1</option>
                    <option value="Term 2">Term 2</option>
                    <option value="Term 3">Term 3</option>
                    <option value="Term 4">Term 4</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Academic Year
                  </label>

                  <input
                    type="number"
                    name="academicYear"
                    value={formData.academicYear}
                    onChange={handleChange}
                    min="2020"
                    max="2100"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                maxLength={1000}
                placeholder="Briefly explain what this document contains..."
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {editingId ? 'Replace Document (Optional)' : 'Select Document *'}
              </label>

              <input
                id="school-document-file"
                type="file"
                name="document"
                onChange={handleChange}
                required={!editingId}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                className="block w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
              />

              <p className="mt-2 text-xs text-slate-500">
                PDF, JPG, PNG, DOC, DOCX, XLS, XLSX, PPT and PPTX. Maximum file size: 10MB.
              </p>
            </div>

            {formData.document && (
              <p className="text-sm text-blue-700">
                Selected file: {formData.document.name}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={
                  saving ||
                  (mode === 'Timetable' && teachers.length === 0)
                }
                className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save Changes'
                    : 'Upload Document'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel Editing
                </button>
              )}
            </div>

          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {modes.find(item => item.value === mode)?.label}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {displayedDocuments.length} document(s) in this section.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                fetchDocuments()
                fetchTeachers()
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading school documents...
            </div>
          ) : displayedDocuments.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-semibold text-slate-700">
                No documents in this section yet.
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Upload a document using the form above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {displayedDocuments.map(item => (
                <div
                  key={item._id}
                  className="p-5 transition hover:bg-slate-50 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {item.title}
                        </h3>

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.status === 'Active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {item.status}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {item.category}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-600">
                        {item.description || 'No description provided.'}
                      </p>

                      <p className="mt-2 text-xs font-semibold text-blue-700">
                        {getAssignmentLabel(item)}
                      </p>

                      {(item.subject || item.term || item.academicYear) && (
                        <p className="mt-2 text-xs text-slate-500">
                          {[item.subject, item.term, item.academicYear]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>{item.originalName}</span>
                        <span>{formatFileSize(item.fileSize)}</span>
                        <span>Uploaded {formatDate(item.createdAt)}</span>
                      </div>

                      {item.uploadedBy && (
                        <p className="mt-2 text-xs text-slate-500">
                          Uploaded by {item.uploadedBy.firstName} {item.uploadedBy.lastName}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => downloadDocument(item)}
                        className="rounded-lg border border-blue-700 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        Download
                      </button>

                      <button
                        type="button"
                        onClick={() => editDocument(item)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </button>

                      {item.status === 'Active' ? (
                        <button
                          type="button"
                          onClick={() => updateStatus(item._id, 'Archived')}
                          className="rounded-lg border border-amber-500 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                        >
                          Archive
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateStatus(item._id, 'Active')}
                          className="rounded-lg border border-green-600 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
                        >
                          Restore
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => deleteDocument(item._id)}
                        className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}

export default SchoolDocumentManagement
