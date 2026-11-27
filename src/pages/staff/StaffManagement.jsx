
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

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

const currentAcademicYear = new Date().getFullYear().toString()

const initialStaffForm = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  phone: '',
  role: 'teacher'
}

const initialAssignmentForm = {
  teacher: '',
  grade: '',
  className: '',
  subject: '',
  academicYear: currentAcademicYear
}

function StaffManagement() {
  const navigate = useNavigate()

  const [staffList, setStaffList] = useState([])
  const [assignments, setAssignments] = useState([])
  const [currentStaff, setCurrentStaff] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingGrades, setSavingGrades] = useState(false)
  const [savingAssignment, setSavingAssignment] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editingTeacher, setEditingTeacher] = useState(null)
  const [selectedGrades, setSelectedGrades] = useState([])

  const [form, setForm] = useState(initialStaffForm)
  const [assignmentForm, setAssignmentForm] = useState(initialAssignmentForm)

  const [assignmentFilter, setAssignmentFilter] = useState('active')

  const fetchStaff = async () => {
    const response = await fetch(`${API_URL}/api/staff/all`, {
      credentials: 'include'
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load staff.')
    }

    setStaffList(data.staff || [])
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
      throw new Error(
        data.message || 'Unable to load teacher assignments.'
      )
    }

    setAssignments(data.assignments || [])
  }

  const loadManagementData = async () => {
    await Promise.all([
      fetchStaff(),
      fetchAssignments()
    ])
  }

  useEffect(() => {
    const initialize = async () => {
      try {
        const response = await fetch(`${API_URL}/api/staff/me`, {
          credentials: 'include'
        })

        if (!response.ok) {
          navigate('/staff/login')
          return
        }

        const data = await response.json()

        setCurrentStaff(data.staff)

        if (data.staff.role !== 'super_admin') {
          setError('Only the Super Admin can manage staff accounts.')
          return
        }

        await loadManagementData()
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    initialize()
  }, [navigate])

  const handleChange = e => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleCreateStaff = async e => {
    e.preventDefault()

    setError('')
    setSuccess('')
    setSaving(true)

    try {
      const response = await fetch(`${API_URL}/api/staff/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(form)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create account.')
      }

      setSuccess(data.message)
      setForm(initialStaffForm)

      await fetchStaff()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const openGradeEditor = member => {
    setEditingTeacher(member)
    setSelectedGrades(member.grades || [])
    setError('')
    setSuccess('')

    document.getElementById('grade-assignment-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  const closeGradeEditor = () => {
    setEditingTeacher(null)
    setSelectedGrades([])
  }

  const toggleGrade = grade => {
    setSelectedGrades(previous =>
      previous.includes(grade)
        ? previous.filter(item => item !== grade)
        : [...previous, grade]
    )
  }

  const saveGradeAssignments = async () => {
    if (!editingTeacher) return

    setError('')
    setSuccess('')
    setSavingGrades(true)

    try {
      const response = await fetch(
        `${API_URL}/api/staff/${editingTeacher._id}/grades`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            grades: selectedGrades
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save grade assignments.')
      }

      setSuccess(data.message)

      await fetchStaff()

      setEditingTeacher(previous =>
        previous
          ? { ...previous, grades: data.staff.grades }
          : null
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingGrades(false)
    }
  }

  const availableTeachers = staffList.filter(member =>
    member.role === 'teacher' &&
    member.isActive &&
    assignmentForm.grade &&
    member.grades?.includes(assignmentForm.grade)
  )

  const handleAssignmentChange = e => {
    const { name, value } = e.target

    setAssignmentForm(previous => ({
      ...previous,
      [name]: value,
      ...(name === 'grade' ? { teacher: '' } : {})
    }))
  }

  const handleCreateAssignment = async e => {
    e.preventDefault()

    setError('')
    setSuccess('')
    setSavingAssignment(true)

    try {
      if (!availableTeachers.some(
        teacher => teacher._id === assignmentForm.teacher
      )) {
        throw new Error(
          'Please select an active teacher assigned to the selected grade.'
        )
      }

      const response = await fetch(
        `${API_URL}/api/teacher-assignments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            teacher: assignmentForm.teacher,
            grade: assignmentForm.grade,
            className: assignmentForm.className.trim(),
            subject: assignmentForm.subject.trim(),
            academicYear: assignmentForm.academicYear.trim()
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to create teacher assignment.'
        )
      }

      setSuccess(data.message)
      setAssignmentForm(previous => ({
        ...initialAssignmentForm,
        academicYear: previous.academicYear
      }))

      await fetchAssignments()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingAssignment(false)
    }
  }

  const handleAssignmentStatusChange = async assignment => {
    setError('')
    setSuccess('')

    const action = assignment.isActive ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this teacher assignment?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        assignment.isActive
          ? `${API_URL}/api/teacher-assignments/${assignment._id}/deactivate`
          : `${API_URL}/api/teacher-assignments/${assignment._id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          ...(assignment.isActive
            ? {}
            : {
                body: JSON.stringify({
                  isActive: true
                })
              })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to update teacher assignment.'
        )
      }

      setSuccess(data.message)
      await fetchAssignments()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleStatusChange = async member => {
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `${API_URL}/api/staff/${member._id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            isActive: !member.isActive
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update account.')
      }

      setSuccess(data.message)
      await fetchStaff()
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredAssignments = assignments.filter(assignment => {
    if (assignmentFilter === 'active') {
      return assignment.isActive
    }

    if (assignmentFilter === 'inactive') {
      return !assignment.isActive
    }

    return true
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading staff management...
      </div>
    )
  }

  if (currentStaff?.role !== 'super_admin') {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-xl shadow-sm p-8 max-w-md text-center">
          <h2 className="text-xl font-bold text-[#1B2A4A]">
            Access Restricted
          </h2>

          <p className="text-gray-600 mt-3">
            {error || 'Only the Super Admin can manage staff accounts.'}
          </p>

          <button
            onClick={() => navigate('/admin/dashboard')}
            className="mt-6 bg-[#1B2A4A] text-white px-5 py-2 rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">

      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold">Masibambane College</h1>
            <p className="text-sm text-gray-300">Staff Management</p>
          </div>

          <button
            onClick={() => navigate('/admin/dashboard')}
            className="bg-white text-[#1B2A4A] px-4 py-2 rounded-lg font-semibold"
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-[#1B2A4A]">
            Staff Management
          </h2>

          <p className="text-gray-600 mt-2">
            Create staff accounts, manage access, assign teaching grades,
            and allocate teachers to classes and subjects.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-lg mb-6">
            {success}
          </div>
        )}

        {/* CREATE STAFF ACCOUNT */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-10">
          <h3 className="text-xl font-bold text-[#1B2A4A] mb-6">
            Create Staff Account
          </h3>

          <form
            onSubmit={handleCreateStaff}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            <input
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              placeholder="First name"
              required
              className="border rounded-lg px-4 py-3"
            />

            <input
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              placeholder="Last name"
              required
              className="border rounded-lg px-4 py-3"
            />

            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email address"
              required
              className="border rounded-lg px-4 py-3"
            />

            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Phone number"
              className="border rounded-lg px-4 py-3"
            />

            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Temporary password (minimum 12 characters)"
              minLength={12}
              required
              className="border rounded-lg px-4 py-3"
            />

            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="border rounded-lg px-4 py-3"
            >
              <option value="teacher">Teacher</option>
              <option value="admin">Admin Staff</option>
              <option value="principal">Principal</option>
            </select>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#1B2A4A] hover:bg-[#263b65] text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-60"
              >
                {saving ? 'Creating Account...' : 'Create Staff Account'}
              </button>
            </div>
          </form>
        </section>

        {/* ASSIGN TEACHING GRADES */}

        {editingTeacher && (
          <section
            id="grade-assignment-section"
            className="bg-white rounded-xl shadow-sm p-6 mb-10 border border-blue-200"
          >
            <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
              <div>
                <p className="text-sm font-semibold text-blue-700">
                  TEACHER GRADE ASSIGNMENTS
                </p>

                <h3 className="text-xl font-bold text-[#1B2A4A] mt-1">
                  {editingTeacher.firstName} {editingTeacher.lastName}
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Select every grade this teacher teaches.
                </p>
              </div>

              <button
                type="button"
                onClick={closeGradeEditor}
                className="text-sm font-semibold text-gray-600 hover:text-gray-900"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {grades.map(grade => (
                <label
                  key={grade}
                  className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition ${
                    selectedGrades.includes(grade)
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedGrades.includes(grade)}
                    onChange={() => toggleGrade(grade)}
                    className="h-4 w-4 accent-blue-700"
                  />

                  <span className="text-sm font-medium">
                    {grade}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-gray-600">
                {selectedGrades.length} grade(s) selected
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeGradeEditor}
                  className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={saveGradeAssignments}
                  disabled={savingGrades}
                  className="rounded-lg bg-[#1B2A4A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#263b65] disabled:opacity-60"
                >
                  {savingGrades ? 'Saving...' : 'Save Grade Assignments'}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ASSIGN TEACHER TO CLASS AND SUBJECT */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-10">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-[#1B2A4A]">
              Assign Teacher to Class and Subject
            </h3>

            <p className="text-sm text-gray-600 mt-2">
              Allocate a teacher to a specific class and subject within
              their assigned teaching grade.
            </p>
          </div>

          <form
            onSubmit={handleCreateAssignment}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Grade *
              </label>

              <select
                name="grade"
                value={assignmentForm.grade}
                onChange={handleAssignmentChange}
                required
                className="w-full border rounded-lg px-4 py-3"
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
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Teacher *
              </label>

              <select
                name="teacher"
                value={assignmentForm.teacher}
                onChange={handleAssignmentChange}
                required
                disabled={!assignmentForm.grade}
                className="w-full border rounded-lg px-4 py-3 disabled:bg-gray-100"
              >
                <option value="">
                  {!assignmentForm.grade
                    ? 'Select a grade first'
                    : availableTeachers.length
                      ? 'Select teacher'
                      : 'No active teachers assigned to this grade'}
                </option>

                {availableTeachers.map(teacher => (
                  <option key={teacher._id} value={teacher._id}>
                    {teacher.firstName} {teacher.lastName}
                  </option>
                ))}
              </select>

              {assignmentForm.grade && availableTeachers.length === 0 && (
                <p className="text-xs text-amber-700 mt-2">
                  First assign this grade to a teacher in the Teaching
                  Grades section below.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Class Name *
              </label>

              <input
                name="className"
                value={assignmentForm.className}
                onChange={handleAssignmentChange}
                placeholder="e.g. 8A"
                required
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Subject *
              </label>

              <input
                name="subject"
                value={assignmentForm.subject}
                onChange={handleAssignmentChange}
                placeholder="e.g. Mathematics"
                required
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Academic Year *
              </label>

              <input
                name="academicYear"
                value={assignmentForm.academicYear}
                onChange={handleAssignmentChange}
                placeholder="e.g. 2026"
                required
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={savingAssignment || !availableTeachers.length}
                className="bg-[#1B2A4A] hover:bg-[#263b65] text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50"
              >
                {savingAssignment
                  ? 'Saving Assignment...'
                  : 'Save Class and Subject Assignment'}
              </button>
            </div>
          </form>
        </section>

        {/* EXISTING TEACHER ASSIGNMENTS */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-10">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <h3 className="text-xl font-bold text-[#1B2A4A]">
                Teacher Class and Subject Assignments
              </h3>

              <p className="text-sm text-gray-600 mt-1">
                View and manage teacher allocations.
              </p>
            </div>

            <select
              value={assignmentFilter}
              onChange={e => setAssignmentFilter(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="active">Active Assignments</option>
              <option value="inactive">Inactive Assignments</option>
              <option value="all">All Assignments</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[850px]">
              <thead>
                <tr className="border-b text-gray-500 text-sm">
                  <th className="py-3">Teacher</th>
                  <th className="py-3">Grade</th>
                  <th className="py-3">Class</th>
                  <th className="py-3">Subject</th>
                  <th className="py-3">Academic Year</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAssignments.map(assignment => (
                  <tr key={assignment._id} className="border-b last:border-0">
                    <td className="py-4 font-medium text-gray-800">
                      {assignment.teacher
                        ? `${assignment.teacher.firstName} ${assignment.teacher.lastName}`
                        : 'Teacher unavailable'}
                    </td>

                    <td className="py-4 text-sm text-gray-700">
                      {assignment.grade}
                    </td>

                    <td className="py-4 text-sm text-gray-700">
                      {assignment.className}
                    </td>

                    <td className="py-4 text-sm text-gray-700">
                      {assignment.subject}
                    </td>

                    <td className="py-4 text-sm text-gray-700">
                      {assignment.academicYear}
                    </td>

                    <td className="py-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${
                        assignment.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {assignment.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="py-4">
                      <button
                        type="button"
                        onClick={() => handleAssignmentStatusChange(assignment)}
                        className={`text-sm font-semibold ${
                          assignment.isActive
                            ? 'text-red-600 hover:text-red-800'
                            : 'text-green-600 hover:text-green-800'
                        }`}
                      >
                        {assignment.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredAssignments.length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-500">
                      No teacher assignments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* REGISTERED STAFF */}

        <section className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-[#1B2A4A]">
              Registered Staff
            </h3>

            <span className="bg-slate-100 px-3 py-1 rounded-full text-sm">
              {staffList.length} Accounts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[850px]">
              <thead>
                <tr className="border-b text-gray-500 text-sm">
                  <th className="py-3">Name</th>
                  <th className="py-3">Email</th>
                  <th className="py-3">Role</th>
                  <th className="py-3">Teaching Grades</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {staffList.map(member => (
                  <tr key={member._id} className="border-b last:border-0">
                    <td className="py-4 font-medium text-gray-800">
                      {member.firstName} {member.lastName}
                    </td>

                    <td className="py-4 text-sm text-gray-600">
                      {member.email}
                    </td>

                    <td className="py-4 text-sm capitalize">
                      {member.role.replace('_', ' ')}
                    </td>

                    <td className="py-4">
                      {member.role === 'teacher' ? (
                        <div className="max-w-xs">
                          {member.grades?.length ? (
                            <div className="flex flex-wrap gap-1">
                              {member.grades.map(grade => (
                                <span
                                  key={grade}
                                  className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700"
                                >
                                  {grade}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-amber-700">
                              No grades assigned
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>

                    <td className="py-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${
                        member.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="py-4">
                      <div className="flex flex-wrap gap-3">
                        {member.role === 'teacher' && (
                          <button
                            type="button"
                            onClick={() => openGradeEditor(member)}
                            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
                          >
                            Assign Grades
                          </button>
                        )}

                        {member.role === 'super_admin' ? (
                          <span className="text-gray-400 text-sm">
                            Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(member)}
                            className={`text-sm font-semibold ${
                              member.isActive
                                ? 'text-red-600'
                                : 'text-green-600'
                            }`}
                          >
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {staffList.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">
                      No staff accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </main>
    </div>
  )
}

export default StaffManagement
