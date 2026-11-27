
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as XLSX from 'xlsx'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function MarksCapture() {
  const { assessmentId } = useParams()

  const [assessment, setAssessment] = useState(null)
  const [learners, setLearners] = useState([])
  const [marks, setMarks] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [staffRole, setStaffRole] = useState('')

  const isOpen = assessment?.status === 'Open'
  const maximumMark = Number(assessment?.maximumMark || 0)

  // Load the logged-in staff member's role
  useEffect(() => {
    const loadStaffRole = async () => {
      try {
        const response = await fetch(`${API_URL}/api/staff/me`, {
          credentials: 'include'
        })

        if (!response.ok) return

        const data = await response.json()
        const staff = data.staff || data.user || data

        setStaffRole(staff.role || '')
      } catch (err) {
        console.error('Unable to identify staff role:', err)
      }
    }

    loadStaffRole()
  }, [])

  // Load assessment and learners
  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/learner-marks/${assessmentId}/class-list`,
        {
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load learners.')
      }

      setAssessment(data.assessment)
      setLearners(data.learners || [])

      const existingMarks = {}

      ;(data.learners || []).forEach((learner) => {
        existingMarks[learner._id] = {
          mark:
            learner.mark === null || learner.mark === undefined
              ? ''
              : String(learner.mark),
          comment: learner.comment || ''
        }
      })

      setMarks(existingMarks)
    } catch (err) {
      setError(err.message || 'Something went wrong while loading marks.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [assessmentId])

  // Download the original assessment document
  const handleDownloadDocument = async () => {
    try {
      setDownloading(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/assessments/${assessmentId}/file?download=true`,
        {
          credentials: 'include'
        }
      )

      if (!response.ok) {
        let errorMessage = 'Unable to download the assessment document.'

        try {
          const data = await response.json()
          errorMessage = data.message || errorMessage
        } catch {
          // Keep the default error message if the response is not JSON.
        }

        throw new Error(errorMessage)
      }

      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')

      const contentDisposition = response.headers.get('Content-Disposition')
      const filenameMatch = contentDisposition?.match(
        /filename\*?=(?:UTF-8''|")?([^";]+)"?/i
      )

      const filename = filenameMatch
        ? decodeURIComponent(filenameMatch[1].trim())
        : assessment?.document?.originalName ||
          assessment?.document?.fileName ||
          'assessment-document'

      link.href = downloadUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(downloadUrl)
    } catch (err) {
      setError(err.message || 'Something went wrong while downloading the document.')
    } finally {
      setDownloading(false)
    }
  }


  // Download Excel marks-capture template
  const handleDownloadExcel = () => {
    setError('')
    setMessage('')

    if (!assessment || learners.length === 0) {
      setError('There are no learners available to export.')
      return
    }

    const assessmentName =
      assessment.assessmentName ||
      assessment.title ||
      assessment.name ||
      'Assessment'

    const worksheetData = [
      ['Masibambane College'],
      ['Marks Capture Template'],
      ['Assessment', assessmentName],
      ['Subject', assessment.subject || ''],
      ['Grade', assessment.grade || ''],
      ['Class', assessment.className || ''],
      ['Term', assessment.term || ''],
      ['Academic Year', assessment.academicYear || ''],
      ['Maximum Mark', maximumMark],
      [],
      [
        'Learner ID',
        'Admission Number',
        'Learner Name',
        'Grade',
        'Class',
        'Mark Obtained',
        'Comment'
      ],
      ...learners.map((learner) => [
        learner._id,
        learner.admissionNumber || learner.learnerNumber || '',
        `${learner.firstName || ''} ${learner.lastName || ''}`.trim(),
        assessment.grade || learner.grade || '',
        assessment.className || learner.className || '',
        marks[learner._id]?.mark ?? '',
        marks[learner._id]?.comment ?? ''
      ])
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)

    worksheet['!cols'] = [
      { wch: 26 },
      { wch: 20 },
      { wch: 30 },
      { wch: 15 },
      { wch: 15 },
      { wch: 18 },
      { wch: 35 }
    ]

    const workbook = XLSX.utils.book_new()

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      'Marks Capture'
    )

    const safeAssessmentName = assessmentName
      .replace(/[\\/:*?"<>|]/g, '')
      .trim()
      .replace(/\s+/g, '_')

    const filename = `Masibambane_${safeAssessmentName}_Marks.xlsx`

    XLSX.writeFile(workbook, filename)

    setMessage('Excel marks-capture template downloaded.')
  }


  const updateMark = (learnerId, value) => {
    setMarks((previous) => ({
      ...previous,
      [learnerId]: {
        ...previous[learnerId],
        mark: value
      }
    }))
  }

  const updateComment = (learnerId, value) => {
    setMarks((previous) => ({
      ...previous,
      [learnerId]: {
        ...previous[learnerId],
        comment: value
      }
    }))
  }

  // Save learner marks
  const handleSave = async () => {
    setError('')
    setMessage('')

    if (!isOpen) {
      setError('Marks can only be captured while the assessment is Open.')
      return
    }

    for (const learner of learners) {
      const learnerMark = marks[learner._id]?.mark ?? ''

      if (learnerMark.trim() !== '') {
        const numericMark = Number(learnerMark)

        if (
          !Number.isFinite(numericMark) ||
          numericMark < 0 ||
          numericMark > maximumMark
        ) {
          setError(
            `Enter a valid mark between 0 and ${maximumMark} for ${learner.firstName} ${learner.lastName}.`
          )
          return
        }
      }
    }

    try {
      setSaving(true)

      const marksToSave = learners.map((learner) => ({
        learnerId: learner._id,
        mark:
          marks[learner._id]?.mark === ''
            ? null
            : Number(marks[learner._id]?.mark),
        comment: marks[learner._id]?.comment || ''
      }))

      const response = await fetch(
        `${API_URL}/api/learner-marks/${assessmentId}/save`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            marks: marksToSave
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save marks.')
      }

      setMessage(data.message || 'Marks saved successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Something went wrong while saving marks.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 disabled:text-gray-500'

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-gray-600">Loading class list...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Role-aware back link */}
       <Link
  to="/teacher/dashboard"
  className="text-sm font-medium text-blue-600 hover:text-blue-800"
>
  ← Back to Teacher Dashboard
</Link>

        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Marks Capture
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              Capture and manage learner marks for this assessment.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading || saving}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh class list
          </button>


  <button
    type="button"
    onClick={handleDownloadExcel}
    disabled={learners.length === 0 || loading}
    className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
  >
    ↓ Download Excel Template
  </button>

        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {assessment && (
          <>
            <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {assessment.assessmentName ||
                      assessment.title ||
                      assessment.name ||
                      'Assessment'}
                  </h2>

                  <p className="mt-1 text-sm text-gray-600">
                    {assessment.subject || 'Subject not specified'}
                  </p>
                </div>

                <span
                  className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    isOpen
                      ? 'bg-green-100 text-green-700'
                      : assessment.status === 'Closed'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {assessment.status || 'Unknown'}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Grade
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {assessment.grade || 'Not specified'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Class
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {assessment.className || 'Not specified'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Term
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {assessment.term || 'Not specified'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Maximum mark
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {maximumMark}
                  </p>
                </div>
              </div>

              {/* Assessment document download */}
              {assessment.document && (
                <div className="mt-6 flex flex-col gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Assessment Document
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {assessment.document.originalName ||
                        assessment.document.fileName ||
                        'Uploaded assessment document'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadDocument}
                    disabled={downloading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {downloading ? (
                      'Downloading...'
                    ) : (
                      <>
                        <span>↓</span>
                        Download Assessment Document
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            {!isOpen && (
              <div className="mt-5 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                This assessment is {assessment.status?.toLowerCase()}.
                Marks are displayed for viewing, but editing and saving are disabled.
              </div>
            )}

            <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-2 border-b border-gray-200 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    Class learner list
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {learners.length} learner(s) in this class
                  </p>
                </div>

                {isOpen && (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || learners.length === 0}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? 'Saving marks...' : 'Save marks'}
                  </button>
                )}
              </div>

              {learners.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="font-medium text-gray-700">
                    No active learners found.
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Check that learners have been registered and assigned to this grade and class.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                          #
                        </th>
                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Admission number
                        </th>
                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Learner name
                        </th>
                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Mark / {maximumMark}
                        </th>
                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Comment
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200 bg-white">
                      {learners.map((learner, index) => (
                        <tr key={learner._id}>
                          <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500">
                            {index + 1}
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-700">
                            {learner.admissionNumber ||
                              learner.learnerNumber ||
                              '—'}
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-gray-900">
                            {learner.firstName} {learner.lastName}
                          </td>

                          <td className="min-w-32 px-5 py-4">
                            <input
                              type="number"
                              min="0"
                              max={maximumMark}
                              step="any"
                              value={marks[learner._id]?.mark ?? ''}
                              onChange={(event) =>
                                updateMark(learner._id, event.target.value)
                              }
                              disabled={!isOpen || saving}
                              placeholder="Enter mark"
                              className={inputClass}
                            />
                          </td>

                          <td className="min-w-64 px-5 py-4">
                            <input
                              type="text"
                              value={marks[learner._id]?.comment ?? ''}
                              onChange={(event) =>
                                updateComment(learner._id, event.target.value)
                              }
                              disabled={!isOpen || saving}
                              placeholder="Optional comment"
                              className={inputClass}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {learners.length > 0 && isOpen && (
                <div className="flex justify-end border-t border-gray-200 p-5">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? 'Saving marks...' : 'Save marks'}
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}

export default MarksCapture
