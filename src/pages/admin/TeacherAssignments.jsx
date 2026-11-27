
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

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

const currentYear = new Date().getFullYear()

const emptyForm = {
  teacher: '',
  grade: '',
  className: '',
  subject: '',
  academicYear: String(currentYear)
}

function TeacherAssignments() {
  const [teachers, setTeachers] = useState([])
  const [assignments, setAssignments] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const [statusFilter, setStatusFilter] = useState('active')
  const [search, setSearch] = useState('')

  const fetchTeachers = async () => {
    const response = await fetch(`${API_URL}/api/staff`, {
      credentials: 'include'
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Could not load teachers.')
    }

    const staffList = Array.isArray(data)
      ? data
      : data.staff || data.teachers || []

    setTeachers(
      staffList.filter(
        staff => staff.role === 'teacher' && staff.isActive !== false
      )
    )
  }

  const fetchAssignments = async () => {
    const response = await fetch(
      `${API_URL}/api/teacher-assignments`,
      {
        credentials: 'include'
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Could not load assignments.')
    }

    setAssignments(
      Array.isArray(data) ? data : data.assignments || []
    )
  }

  const loadPage = async () => {
    try {
      setLoading(true)
      setError('')

      await Promise.all([
        fetchTeachers(),
        fetchAssignments()
      ])
    } catch (err) {
      setError(err.message || 'Could not load teacher assignments.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPage()
  }, [])

  const handleChange = event => {
    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const openAddForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = assignment => {
    setForm({
      teacher: assignment.teacher?._id || assignment.teacher || '',
      grade: assignment.grade || '',
      className: assignment.className || '',
      subject: assignment.subject || '',
      academicYear: assignment.academicYear || String(currentYear)
    })

    setEditingId(assignment._id)
    setError('')
    setSuccess('')
    setShowForm(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  const handleSubmit = async event => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const url = editingId
        ? `${API_URL}/api/teacher-assignments/${editingId}`
        : `${API_URL}/api/teacher-assignments`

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
        throw new Error(data.message || 'Could not save assignment.')
      }

      setSuccess(
        editingId
          ? 'Teacher assignment updated successfully.'
          : 'Teacher assigned successfully.'
      )

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)

      await fetchAssignments()
    } catch (err) {
      setError(err.message || 'Could not save assignment.')
    } finally {
      setSaving(false)
    }
  }

  const deactivateAssignment = async assignment => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${assignment.teacher?.firstName || ''} ${assignment.teacher?.lastName || ''}'s ${assignment.subject} assignment for ${assignment.className}?`
    )

    if (!confirmed) return

    try {
      setError('')
      setSuccess('')

      const response = await fetch(
        `${API_URL}/api/teacher-assignments/${assignment._id}/deactivate`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not deactivate assignment.')
      }

      setSuccess('Assignment deactivated successfully.')
      await fetchAssignments()
    } catch (err) {
      setError(err.message || 'Could not deactivate assignment.')
    }
  }

  const filteredAssignments = assignments.filter(assignment => {
    const teacherName = `${assignment.teacher?.firstName || ''} ${assignment.teacher?.lastName || ''}`

    const matchesSearch = [
      teacherName,
      assignment.grade,
      assignment.className,
      assignment.subject,
      assignment.academicYear
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && assignment.isActive) ||
      (statusFilter === 'inactive' && !assignment.isActive)

    return matchesSearch && matchesStatus
  })

  const activeCount = assignments.filter(
    assignment => assignment.isActive
  ).length

  const inactiveCount = assignments.filter(
    assignment => !assignment.isActive
  ).length

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8">
          <Link
            to="/admin/school-management"
            className="mb-4 inline-flex items-center text-sm font-medium text-blue-700 hover:underline"
          >
            ← Back to School Management
          </Link>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Teacher Assignments
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                Assign teachers to grades, classes and subjects.
              </p>
            </div>

            <button
              type="button"
              onClick={openAddForm}
              className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
            >
              + Assign Teacher
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Summary */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Assignments</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {assignments.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Active Assignments</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Inactive Assignments</p>
            <p className="mt-2 text-3xl font-bold text-gray-500">
              {inactiveCount}
            </p>
          </div>
        </div>

        {/* Assignment Form */}
        {showForm && (
          <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Teacher Assignment' : 'New Teacher Assignment'}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingId(null)
                  setForm(emptyForm)
                }}
                className="text-sm font-medium text-gray-500 hover:text-gray-800"
              >
                Close
              </button>
            </div>

            {teachers.length === 0 ? (
              <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">
                No active teachers were found. Please add or activate teachers
                in Staff Management first.
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Teacher *
                    </label>

                    <select
                      name="teacher"
                      value={form.teacher}
                      onChange={handleChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">Select teacher</option>

                      {teachers.map(teacher => (
                        <option key={teacher._id} value={teacher._id}>
                          {teacher.firstName} {teacher.lastName}
                          {teacher.email ? ` (${teacher.email})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Grade *
                    </label>

                    <select
                      name="grade"
                      value={form.grade}
                      onChange={handleChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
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
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Class *
                    </label>

                    <input
                      type="text"
                      name="className"
                      value={form.className}
                      onChange={handleChange}
                      placeholder="e.g. 5A, 5B, 6A"
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                      Enter the class name, for example 5A.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Subject *
                    </label>

                    <input
                      type="text"
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      placeholder="e.g. Mathematics"
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Academic Year *
                    </label>

                    <input
                      type="number"
                      name="academicYear"
                      value={form.academicYear}
                      onChange={handleChange}
                      min="2020"
                      max="2100"
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving || teachers.length === 0}
                    className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving
                      ? 'Saving...'
                      : editingId
                        ? 'Update Assignment'
                        : 'Save Assignment'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false)
                      setEditingId(null)
                      setForm(emptyForm)
                    }}
                    className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Assignments List */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-5">
            <h2 className="text-lg font-bold text-gray-900">
              Existing Assignments
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              View and manage teacher class and subject allocations.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search teacher, class or subject..."
              className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />

            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Active assignments</option>
              <option value="inactive">Inactive assignments</option>
              <option value="all">All assignments</option>
            </select>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading assignments...
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-medium text-gray-700">
                No assignments found.
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Create a teacher assignment to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Teacher
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Grade
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Class
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Subject
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Year
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Status
                    </th>

                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 bg-white">
                  {filteredAssignments.map(assignment => (
                    <tr key={assignment._id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-5 py-4">
                        <p className="text-sm font-medium text-gray-900">
                          {assignment.teacher?.firstName}{' '}
                          {assignment.teacher?.lastName}
                        </p>

                        <p className="text-xs text-gray-500">
                          {assignment.teacher?.email}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-700">
                        {assignment.grade}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-gray-700">
                        {assignment.className}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-700">
                        {assignment.subject}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-700">
                        {assignment.academicYear}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            assignment.isActive
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {assignment.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditForm(assignment)}
                            className="text-sm font-medium text-blue-700 hover:underline"
                          >
                            Edit
                          </button>

                          {assignment.isActive && (
                            <button
                              type="button"
                              onClick={() => deactivateAssignment(assignment)}
                              className="text-sm font-medium text-red-700 hover:underline"
                            >
                              Deactivate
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

          <div className="border-t border-gray-200 px-5 py-4 text-xs text-gray-500">
            Showing {filteredAssignments.length} of {assignments.length} assignments
          </div>
        </div>
      </div>
    </div>
  )
}

export default TeacherAssignments
