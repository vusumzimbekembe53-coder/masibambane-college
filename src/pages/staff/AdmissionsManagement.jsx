
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function AdmissionsManagement() {
  const navigate = useNavigate()

  const [applications, setApplications] = useState([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const fetchApplications = useCallback(async (isRefresh = false) => {
    try {
      setError('')

      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      // Check staff authentication
      const staffResponse = await fetch(`${API_URL}/api/staff/me`, {
        credentials: 'include'
      })

      if (!staffResponse.ok) {
        navigate('/staff/login')
        return
      }

      const staffData = await staffResponse.json()

      if (!staffData.staff) {
        throw new Error('Unable to verify staff account.')
      }

      // Check staff permissions
      if (!['super_admin', 'principal', 'admin'].includes(staffData.staff.role)) {
        navigate('/teacher/dashboard')
        return
      }

      // Fetch applications
      const response = await fetch(`${API_URL}/api/admissions`, {
        credentials: 'include'
      })

      // Read response safely
      const contentType = response.headers.get('content-type')

      if (!contentType || !contentType.includes('application/json')) {
        throw new Error(
          'The server returned an unexpected response. Check that your backend is running on port 5000.'
        )
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load applications.')
      }

      setApplications(data.applications || [])

    } catch (err) {
      console.error('Admissions loading error:', err)
      setError(err.message || 'Something went wrong while loading applications.')

    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [navigate])

  useEffect(() => {
    fetchApplications()
  }, [fetchApplications])

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/staff/logout`, {
        method: 'POST',
        credentials: 'include'
      })
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      navigate('/staff/login')
    }
  }

  const filteredApplications =
    statusFilter === 'All'
      ? applications
      : applications.filter(
          application => application.status === statusFilter
        )

  const formatDate = (date) => {
    if (!date) return 'Not available'

    return new Date(date).toLocaleDateString('en-ZA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-700'

      case 'Under Review':
        return 'bg-blue-100 text-blue-700'

      case 'Unsuccessful':
        return 'bg-red-100 text-red-700'

      default:
        return 'bg-yellow-100 text-yellow-700'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1B2A4A] mx-auto mb-4"></div>
          <p className="text-gray-600">Loading applications...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

          <div>
            <h1 className="text-2xl font-bold">
              Admissions Management
            </h1>

            <p className="text-sm text-gray-300 mt-1">
              Review and manage learner applications
            </p>
          </div>

          <div className="flex flex-wrap gap-3">

            <button
                onClick={() => navigate('/admin/admissions/reports')}
                className="bg-[#C5A253] text-[#1B2A4A] px-4 py-2 rounded-lg font-semibold hover:bg-[#d6b66b] transition"
              >
                Admissions Reports
              </button>

            <button
              onClick={() => navigate('/admin/dashboard')}
              className="bg-white text-[#1B2A4A] px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Back to Dashboard
            </button>

            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition"
            >
              Logout
            </button>

          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            <p className="font-semibold">
              Unable to load applications
            </p>

            <p className="text-sm mt-1">
              {error}
            </p>

            <button
              onClick={() => fetchApplications(true)}
              disabled={refreshing}
              className="mt-3 bg-red-700 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-800 disabled:opacity-50"
            >
              {refreshing ? 'Retrying...' : 'Try Again'}
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

          <div className="bg-white p-5 rounded-xl shadow-sm">
            <p className="text-gray-500 text-sm">
              Total Applications
            </p>

            <h2 className="text-3xl font-bold mt-2 text-[#1B2A4A]">
              {applications.length}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm">
            <p className="text-gray-500 text-sm">
              Pending Applications
            </p>

            <h2 className="text-3xl font-bold text-yellow-600 mt-2">
              {applications.filter(app => app.status === 'Pending').length}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm">
            <p className="text-gray-500 text-sm">
              Approved Applications
            </p>

            <h2 className="text-3xl font-bold text-green-600 mt-2">
              {applications.filter(app => app.status === 'Approved').length}
            </h2>
          </div>

        </div>

        {/* Applications Table */}
        <div className="bg-white rounded-xl shadow-sm p-6">

          <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">

            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Learner Applications
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                View submitted admission applications.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2 bg-white"
              >
                <option value="All">All Applications</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved</option>
                <option value="Unsuccessful">Unsuccessful</option>
              </select>

              <button
                onClick={() => fetchApplications(true)}
                disabled={refreshing}
                className="bg-[#1B2A4A] text-white px-4 py-2 rounded-lg hover:bg-[#263c65] transition disabled:opacity-50"
              >
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>

            </div>
          </div>

          {filteredApplications.length === 0 ? (

            <div className="text-center py-12 text-gray-500">
              {applications.length === 0
                ? 'No applications found.'
                : 'No applications match this status filter.'}
            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left">

                <thead>
                  <tr className="border-b text-gray-500 text-sm">
                    <th className="py-4 pr-4">Reference</th>
                    <th className="py-4 pr-4">Learner</th>
                    <th className="py-4 pr-4">Grade</th>
                    <th className="py-4 pr-4">Parent</th>
                    <th className="py-4 pr-4">Date Submitted</th>
                    <th className="py-4 pr-4">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredApplications.map((application) => (

                   <tr
                        key={application._id}
                        onClick={() => navigate(`/admin/admissions/${application._id}`)}
                        className="border-b last:border-0 hover:bg-blue-50 cursor-pointer transition"
                        title="View application details"
                      >

                      <td className="py-4 pr-4 text-sm font-medium text-[#1B2A4A]">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/admissions/${application._id}`)}
                  className="hover:underline"
                >
                  {application.referenceNumber}
                </button>
              </td>

                      <td className="py-4 pr-4">
                        <p className="font-medium text-gray-800">
                          {application.learner?.name} {application.learner?.surname}
                        </p>
                      </td>

                      <td className="py-4 pr-4 text-sm">
                        {application.learner?.grade}
                      </td>

                      <td className="py-4 pr-4 text-sm">
                        {application.parent?.name} {application.parent?.surname}
                      </td>

                      <td className="py-4 pr-4 text-sm">
                        {formatDate(application.createdAt)}
                      </td>

                      <td className="py-4 pr-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(application.status)}`}>
                          {application.status}
                        </span>
                      </td>

                    </tr>

                  ))}
                </tbody>

              </table>

            </div>
          )}

          <p className="text-sm text-gray-500 mt-5">
            Showing {filteredApplications.length} of {applications.length} applications.
          </p>

        </div>

      </main>
    </div>
  )
}

export default AdmissionsManagement
