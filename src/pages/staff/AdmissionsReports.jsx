
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function AdmissionsReports() {
  const navigate = useNavigate()

  const [reports, setReports] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const fetchReports = useCallback(async (isRefresh = false) => {
    try {
      setError('')

      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      const staffResponse = await fetch(`${API_URL}/api/staff/me`, {
        credentials: 'include'
      })

      if (!staffResponse.ok) {
        navigate('/staff/login')
        return
      }

      const staffData = await staffResponse.json()

      if (!['super_admin', 'principal', 'admin'].includes(staffData.staff?.role)) {
        navigate('/teacher/dashboard')
        return
      }

      const response = await fetch(`${API_URL}/api/admissions/reports`, {
        credentials: 'include'
      })

      const contentType = response.headers.get('content-type')

      if (!contentType?.includes('application/json')) {
        throw new Error('Unexpected server response. Please check your backend.')
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load admissions reports.')
      }

      setReports(data.reports)

    } catch (err) {
      console.error('Admissions reports error:', err)
      setError(err.message || 'Unable to load reports.')

    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [navigate])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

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

  // Export admissions reports to Excel
  const exportToExcel = () => {
    if (!reports) return

    try {
      const summaryData = [
        ['MASIBAMBANE COLLEGE'],
        ['ADMISSIONS REPORT'],
        ['Generated:', new Date().toLocaleString()],
        [],
        ['APPLICATION STATISTICS'],
        ['Category', 'Total'],
        ['Total Applications', reports.totalApplications],
        ['Pending', reports.pending],
        ['Under Review', reports.underReview],
        ['Approved', reports.approved],
        ['Unsuccessful', reports.unsuccessful]
      ]

      const gradeData = [
        ['MASIBAMBANE COLLEGE'],
        ['APPLICATIONS BY GRADE'],
        ['Generated:', new Date().toLocaleString()],
        [],
        ['Grade', 'Number of Applications'],
        ...reports.applicationsByGrade.map(item => [
          item.grade,
          item.total
        ])
      ]

      const workbook = XLSX.utils.book_new()

      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
      const gradeSheet = XLSX.utils.aoa_to_sheet(gradeData)

      summarySheet['!cols'] = [
        { wch: 28 },
        { wch: 20 }
      ]

      gradeSheet['!cols'] = [
        { wch: 20 },
        { wch: 30 }
      ]

      XLSX.utils.book_append_sheet(
        workbook,
        summarySheet,
        'Summary'
      )

      XLSX.utils.book_append_sheet(
        workbook,
        gradeSheet,
        'Applications by Grade'
      )

      const excelBuffer = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array'
      })

      const file = new Blob([excelBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })

      const today = new Date().toISOString().slice(0, 10)

      saveAs(
        file,
        `Masibambane_Admissions_Report_${today}.xlsx`
      )

    } catch (err) {
      console.error('Excel export error:', err)
      setError('Unable to export the Excel report. Please try again.')
    }
  }

  const summaryCards = reports ? [
    {
      title: 'Total Applications',
      value: reports.totalApplications,
      color: 'text-[#1B2A4A]'
    },
    {
      title: 'Pending',
      value: reports.pending,
      color: 'text-yellow-600'
    },
    {
      title: 'Under Review',
      value: reports.underReview,
      color: 'text-blue-600'
    },
    {
      title: 'Approved',
      value: reports.approved,
      color: 'text-green-600'
    },
    {
      title: 'Unsuccessful',
      value: reports.unsuccessful,
      color: 'text-red-600'
    }
  ] : []

  const maxGradeApplications = Math.max(
    1,
    ...(reports?.applicationsByGrade || []).map(item => item.total)
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1B2A4A] mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admissions reports...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">

      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

          <div>
            <h1 className="text-2xl font-bold">
              Admissions Reports
            </h1>

            <p className="text-sm text-gray-300 mt-1">
              Application statistics and grade distribution
            </p>
          </div>

          <div className="flex flex-wrap gap-3">

            <button
              onClick={() => navigate('/admin/admissions')}
              className="bg-white text-[#1B2A4A] px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Back to Admissions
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

      <main className="max-w-7xl mx-auto px-6 py-8">

        {error && (
          <div className="bg-red-100 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            <p className="font-semibold">Notice</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        )}

        {reports && (
          <>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">

              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  Admissions Overview
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Live statistics from the admissions database.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">

                <button
                  onClick={exportToExcel}
                  className="bg-[#C5A253] text-[#1B2A4A] px-5 py-2 rounded-lg font-semibold hover:bg-[#d6b66b] transition"
                >
                  Export to Excel
                </button>

                <button
                  onClick={() => fetchReports(true)}
                  disabled={refreshing}
                  className="bg-[#1B2A4A] text-white px-5 py-2 rounded-lg hover:bg-[#263c65] disabled:opacity-50"
                >
                  {refreshing ? 'Refreshing...' : 'Refresh Reports'}
                </button>

              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">

              {summaryCards.map(card => (
                <div
                  key={card.title}
                  className="bg-white p-5 rounded-xl shadow-sm"
                >
                  <p className="text-gray-500 text-sm">
                    {card.title}
                  </p>

                  <h3 className={`text-3xl font-bold mt-3 ${card.color}`}>
                    {card.value}
                  </h3>
                </div>
              ))}

            </div>

            {/* Applications by Grade */}
            <div className="bg-white rounded-xl shadow-sm p-6">

              <h2 className="text-xl font-bold text-gray-800">
                Applications by Grade
              </h2>

              <p className="text-sm text-gray-500 mt-1 mb-8">
                Number of applications received for each grade.
              </p>

              {reports.applicationsByGrade.length === 0 ? (
                <p className="text-center text-gray-500 py-10">
                  No grade application data available.
                </p>
              ) : (
                <div className="space-y-6">

                  {reports.applicationsByGrade.map(item => (
                    <div key={item.grade}>

                      <div className="flex justify-between items-center mb-2">

                        <span className="font-medium text-gray-700">
                          {item.grade}
                        </span>

                        <span className="font-bold text-[#1B2A4A]">
                          {item.total}
                        </span>

                      </div>

                      <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">

                        <div
                          className="bg-[#C5A253] h-4 rounded-full transition-all duration-500"
                          style={{
                            width: `${(item.total / maxGradeApplications) * 100}%`
                          }}
                        />

                      </div>

                    </div>
                  ))}

                </div>
              )}

            </div>

            {/* Status Summary */}
            <div className="bg-white rounded-xl shadow-sm p-6 mt-8">

              <h2 className="text-xl font-bold text-gray-800 mb-5">
                Application Status Summary
              </h2>

              <div className="space-y-4">

                {[
                  { label: 'Pending', value: reports.pending, color: 'bg-yellow-500' },
                  { label: 'Under Review', value: reports.underReview, color: 'bg-blue-500' },
                  { label: 'Approved', value: reports.approved, color: 'bg-green-500' },
                  { label: 'Unsuccessful', value: reports.unsuccessful, color: 'bg-red-500' }
                ].map(item => {

                  const percentage = reports.totalApplications > 0
                    ? (item.value / reports.totalApplications) * 100
                    : 0

                  return (
                    <div key={item.label}>

                      <div className="flex justify-between text-sm mb-2">

                        <span className="text-gray-700 font-medium">
                          {item.label}
                        </span>

                        <span className="text-gray-600">
                          {item.value} ({percentage.toFixed(1)}%)
                        </span>

                      </div>

                      <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">

                        <div
                          className={`${item.color} h-3 rounded-full transition-all duration-500`}
                          style={{ width: `${percentage}%` }}
                        />

                      </div>

                    </div>
                  )
                })}

              </div>

            </div>

          </>
        )}

      </main>
    </div>
  )
}

export default AdmissionsReports
