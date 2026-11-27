
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const grades = [
  'Grade R',
  'Grade 1', 'Grade 2', 'Grade 3',
  'Grade 4', 'Grade 5', 'Grade 6',
  'Grade 7', 'Grade 8', 'Grade 9',
  'Grade 10', 'Grade 11', 'Grade 12'
]

const initialForm = {
  title: '',
  description: '',
  grade: '',
  className: '',
  subject: '',
  assignedTeacher: '',
  term: '1',
  academicYear: String(new Date().getFullYear()),
  maximumMark: '',
  assessmentDate: ''
}

const allowedDocumentTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

const allowedExtensions = ['.pdf', '.doc', '.docx']

function AssessmentManagement() {
  const [form, setForm] = useState(initialForm)
  const [documentFile, setDocumentFile] = useState(null)

  const [assessments, setAssessments] = useState([])
  const [learners, setLearners] = useState([])
  const [teachers, setTeachers] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [filterGrade, setFilterGrade] = useState('')
  const [filterTerm, setFilterTerm] = useState('')

  const [documentAction, setDocumentAction] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [
        assessmentResponse,
        learnerResponse,
        teacherResponse
      ] = await Promise.all([
        fetch(`${API_URL}/api/assessments`, {
          credentials: 'include'
        }),
        fetch(`${API_URL}/api/learners?status=Active`, {
          credentials: 'include'
        }),
        fetch(`${API_URL}/api/staff/teachers`, {
          credentials: 'include'
        })
      ])

      const assessmentData = await assessmentResponse.json()
      const learnerData = await learnerResponse.json()
      const teacherData = await teacherResponse.json()

      if (!assessmentResponse.ok) {
        throw new Error(
          assessmentData.message || 'Unable to load assessments.'
        )
      }

      if (!learnerResponse.ok) {
        throw new Error(
          learnerData.message || 'Unable to load learners.'
        )
      }

      if (!teacherResponse.ok) {
        throw new Error(
          teacherData.message || 'Unable to load teachers.'
        )
      }

      setAssessments(assessmentData.assessments || [])
      setLearners(learnerData.learners || [])
      setTeachers(teacherData.teachers || [])
    } catch (err) {
      setError(err.message || 'Unable to load assessment information.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const availableClasses = [
    ...new Set(
      learners
        .filter(learner => learner.grade === form.grade)
        .map(learner => learner.className)
    )
  ].sort()

  // Show active teachers who are registered for the selected grade.
  // The backend verifies the exact class, subject and academic year.
  const availableTeachers = teachers
    .filter(teacher =>
      Array.isArray(teacher.grades) &&
      teacher.grades.includes(form.grade)
    )
    .sort((a, b) =>
      `${a.firstName} ${a.lastName}`.localeCompare(
        `${b.firstName} ${b.lastName}`
      )
    )

  const handleChange = event => {
    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value,
      ...(
        ['grade', 'className', 'subject', 'academicYear'].includes(name)
          ? { assignedTeacher: '' }
          : {}
      ),
      ...(name === 'grade' ? { className: '' } : {})
    }))
  }

  const validateDocument = file => {
    if (!file) return true

    const extension = file.name
      .substring(file.name.lastIndexOf('.'))
      .toLowerCase()

    if (
      !allowedExtensions.includes(extension) ||
      !allowedDocumentTypes.includes(file.type)
    ) {
      setError('Only PDF, DOC and DOCX documents are allowed.')
      return false
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('The assessment document must not exceed 10MB.')
      return false
    }

    setError('')
    return true
  }

  const handleDocumentChange = event => {
    const file = event.target.files?.[0] || null

    if (!file) {
      setDocumentFile(null)
      return
    }

    if (!validateDocument(file)) {
      event.target.value = ''
      setDocumentFile(null)
      return
    }

    setDocumentFile(file)
  }

  const handleCreate = async event => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const formData = new FormData()

      Object.entries(form).forEach(([key, value]) => {
        formData.append(
          key,
          key === 'assessmentDate' && !value ? '' : value
        )
      })

      if (documentFile) {
        formData.append('document', documentFile)
      }

      const response = await fetch(`${API_URL}/api/assessments`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create assessment.')
      }

      setMessage('Assessment created successfully.')
      setForm(initialForm)
      setDocumentFile(null)

      event.target.reset()

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (assessment, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to change this assessment to ${status}?`
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/assessments/${assessment._id}/status`,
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
        throw new Error(
          data.message || 'Unable to update assessment.'
        )
      }

      setMessage(`Assessment ${status.toLowerCase()} successfully.`)

      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  const replaceDocument = async (assessment, file, event) => {
    if (!file) return

    if (!validateDocument(file)) {
      event.target.value = ''
      return
    }

    const confirmed = window.confirm(
      `Replace the attached document for "${assessment.title}"?`
    )

    if (!confirmed) {
      event.target.value = ''
      return
    }

    setDocumentAction(assessment._id)
    setError('')
    setMessage('')

    try {
      const formData = new FormData()
      formData.append('document', file)

      const response = await fetch(
        `${API_URL}/api/assessments/${assessment._id}`,
        {
          method: 'PATCH',
          credentials: 'include',
          body: formData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to replace assessment document.'
        )
      }

      setMessage('Assessment document replaced successfully.')

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setDocumentAction('')
      event.target.value = ''
    }
  }

  const removeDocument = async assessment => {
    const confirmed = window.confirm(
      `Remove the attached document from "${assessment.title}"?`
    )

    if (!confirmed) return

    setDocumentAction(assessment._id)
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/assessments/${assessment._id}/file`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to remove assessment document.'
        )
      }

      setMessage('Assessment document removed successfully.')

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setDocumentAction('')
    }
  }

  const filteredAssessments = assessments.filter(assessment => {
    const gradeMatch =
      !filterGrade || assessment.grade === filterGrade

    const termMatch =
      !filterTerm || String(assessment.term) === filterTerm

    return gradeMatch && termMatch
  })

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

  const labelClass =
    'mb-1.5 block text-sm font-medium text-gray-700'

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/admin/school-management"
              className="mb-3 inline-block text-sm text-blue-700 hover:underline"
            >
              ← Back to School Management
            </Link>

            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Assessment Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Create and manage learner assessments.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Create Assessment */}
        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="mb-1 text-lg font-semibold text-gray-900">
            Create New Assessment
          </h2>

          <p className="mb-6 text-sm text-gray-500">
            Complete the details below to create an assessment for a class.
          </p>

          <form onSubmit={handleCreate} className="space-y-5">

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelClass}>Assessment Title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Mathematics Test 1"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Grade *</label>
                <select
                  name="grade"
                  value={form.grade}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select grade</option>
                  {grades.map(grade => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Class *</label>
                <select
                  name="className"
                  value={form.className}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  disabled={!form.grade}
                >
                  <option value="">Select class</option>
                  {availableClasses.map(className => (
                    <option key={className} value={className}>
                      {className}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Subject *</label>
                <input
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Mathematics"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Term *</label>
                <select
                  name="term"
                  value={form.term}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  {[1, 2, 3, 4].map(term => (
                    <option key={term} value={term}>
                      Term {term}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Academic Year *</label>
                <input
                  type="number"
                  name="academicYear"
                  value={form.academicYear}
                  onChange={handleChange}
                  className={inputClass}
                  min="2020"
                  max="2100"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Maximum Mark *</label>
                <input
                  type="number"
                  name="maximumMark"
                  value={form.maximumMark}
                  onChange={handleChange}
                  className={inputClass}
                  min="1"
                  step="any"
                  placeholder="e.g. 50"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Assessment Date</label>
                <input
                  type="date"
                  name="assessmentDate"
                  value={form.assessmentDate}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              {/* Assign Teacher */}
              <div>
                <label className={labelClass}>
                  Assign Teacher *
                </label>

                <select
                  name="assignedTeacher"
                  value={form.assignedTeacher}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  disabled={!form.grade}
                >
                  <option value="">Select teacher</option>

                  {availableTeachers.map(teacher => (
                    <option key={teacher._id} value={teacher._id}>
                      {teacher.firstName} {teacher.lastName}
                    </option>
                  ))}
                </select>

                {!form.grade && (
                  <p className="mt-1 text-xs text-gray-500">
                    Select a grade first.
                  </p>
                )}

                {form.grade && availableTeachers.length === 0 && (
                  <p className="mt-1 text-xs text-red-600">
                    No active teachers are registered for this grade.
                  </p>
                )}

                {form.grade && availableTeachers.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    The selected teacher must also have an active assignment
                    for this class and subject.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Instructions / Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className={inputClass}
                rows="3"
                placeholder="Optional assessment instructions..."
              />
            </div>

            {/* Assessment document */}
            <div>
              <label className={labelClass}>
                Assessment Document
              </label>

              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleDocumentChange}
                className={inputClass}
              />

              <p className="mt-2 text-xs text-gray-500">
                Attach the assignment or assessment paper in PDF or Word format.
                Maximum file size: 10MB.
              </p>

              {documentFile && (
                <p className="mt-2 text-sm font-medium text-green-700">
                  Selected: {documentFile.name}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Creating...' : 'Create Assessment'}
              </button>
            </div>
          </form>
        </section>

        {/* Assessment List */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Existing Assessments
              </h2>

              <p className="text-sm text-gray-500">
                {filteredAssessments.length} assessment(s)
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={filterGrade}
                onChange={event => setFilterGrade(event.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All grades</option>
                {grades.map(grade => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>

              <select
                value={filterTerm}
                onChange={event => setFilterTerm(event.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All terms</option>
                {[1, 2, 3, 4].map(term => (
                  <option key={term} value={term}>
                    Term {term}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-gray-500">
              Loading assessments...
            </p>
          ) : filteredAssessments.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No assessments found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                    <th className="px-3 py-3">Assessment</th>
                    <th className="px-3 py-3">Grade / Class</th>
                    <th className="px-3 py-3">Subject</th>
                    <th className="px-3 py-3">Assigned Teacher</th>
                    <th className="px-3 py-3">Term</th>
                    <th className="px-3 py-3">Maximum</th>
                    <th className="px-3 py-3">Document</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAssessments.map(assessment => (
                    <tr
                      key={assessment._id}
                      className="border-b last:border-0 hover:bg-gray-50"
                    >
                      <td className="px-3 py-4 font-medium text-gray-900">
                        {assessment.title}

                        <p className="mt-1 text-xs text-gray-500">
                          {assessment.academicYear}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        {assessment.grade}

                        <p className="text-xs text-gray-500">
                          {assessment.className}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        {assessment.subject}
                      </td>

                      <td className="px-3 py-4">
                        {assessment.assignedTeacher ? (
                          <span className="font-medium text-gray-800">
                            {assessment.assignedTeacher.firstName}{' '}
                            {assessment.assignedTeacher.lastName}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">
                            Not assigned
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        Term {assessment.term}
                      </td>

                      <td className="px-3 py-4">
                        {assessment.maximumMark}
                      </td>

                      <td className="px-3 py-4">
                        {assessment.document?.storagePath ? (
                          <div className="space-y-2">
                            <p className="max-w-[180px] break-words text-xs text-gray-700">
                              {assessment.document.originalName}
                            </p>

                            <a
                              href={`${API_URL}/api/assessments/${assessment._id}/file`}
                              target="_blank"
                              rel="noreferrer"
                              className="block text-xs font-medium text-blue-700 hover:underline"
                            >
                              Download document
                            </a>

                            {assessment.status === 'Open' && (
                              <>
                                <label className="block cursor-pointer text-xs font-medium text-indigo-700 hover:underline">
                                  {documentAction === assessment._id
                                    ? 'Replacing...'
                                    : 'Replace document'}

                                  <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                    className="hidden"
                                    disabled={documentAction === assessment._id}
                                    onChange={event =>
                                      replaceDocument(
                                        assessment,
                                        event.target.files?.[0],
                                        event
                                      )
                                    }
                                  />
                                </label>

                                <button
                                  type="button"
                                  onClick={() => removeDocument(assessment)}
                                  disabled={documentAction === assessment._id}
                                  className="block text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                                >
                                  Remove document
                                </button>
                              </>
                            )}
                          </div>
                        ) : (
                          assessment.status === 'Open' ? (
                            <label className="cursor-pointer text-xs font-medium text-blue-700 hover:underline">
                              {documentAction === assessment._id
                                ? 'Uploading...'
                                : 'Attach document'}

                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                className="hidden"
                                disabled={documentAction === assessment._id}
                                onChange={event =>
                                  replaceDocument(
                                    assessment,
                                    event.target.files?.[0],
                                    event
                                  )
                                }
                              />
                            </label>
                          ) : (
                            <span className="text-xs text-gray-400">
                              No document
                            </span>
                          )
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          assessment.status === 'Open'
                            ? 'bg-green-100 text-green-700'
                            : assessment.status === 'Closed'
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-gray-100 text-gray-600'
                        }`}>
                          {assessment.status}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex flex-wrap items-center gap-3">
                          {assessment.status === 'Open' && (
                            <>
                              <Link
                                to={`/admin/school-management/marks-capture/${assessment._id}`}
                                className="text-xs font-semibold text-blue-700 hover:underline"
                              >
                                Capture Marks
                              </Link>

                              <button
                                type="button"
                                onClick={() =>
                                  updateStatus(assessment, 'Closed')
                                }
                                className="text-xs font-medium text-yellow-700 hover:underline"
                              >
                                Close
                              </button>
                            </>
                          )}

                          {assessment.status === 'Closed' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateStatus(assessment, 'Open')
                              }
                              className="text-xs font-medium text-green-700 hover:underline"
                            >
                              Reopen
                            </button>
                          )}

                          {assessment.status !== 'Archived' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateStatus(assessment, 'Archived')
                              }
                              className="text-xs font-medium text-red-700 hover:underline"
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </div>
  )
}

export default AssessmentManagement
