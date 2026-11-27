
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const statuses = ['Pending', 'Reviewed', 'Approved', 'Declined']

function TeacherAbsenceReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [updatingId, setUpdatingId] = useState('')
  const [downloadingId, setDownloadingId] = useState('')
  const [selectedReport, setSelectedReport] = useState(null)

  useEffect(() => {
    fetchReports()
  }, [])

  const fetchReports = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}/api/teacher-absence`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load absence reports.')
      }

      setReports(Array.isArray(data) ? data : data.reports || [])
    } catch (err) {
      setError(err.message || 'Something went wrong while loading reports.')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (reportId, status) => {
    try {
      setUpdatingId(reportId)
      setError('')
      setSuccess('')

      const response = await fetch(
        `${API_URL}/api/teacher-absence/${reportId}/status`,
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
        throw new Error(data.message || 'Failed to update report status.')
      }

      const updatedReport = data.report

      setReports(previous =>
        previous.map(report =>
          report._id === reportId
            ? { ...report, ...(updatedReport || {}), status }
            : report
        )
      )

      if (selectedReport?._id === reportId) {
        setSelectedReport(previous => ({
          ...previous,
          ...(updatedReport || {}),
          status
        }))
      }

      setSuccess('Report status updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update report status.')
    } finally {
      setUpdatingId('')
    }
  }

  const downloadDoctorsNote = async report => {
    try {
      setDownloadingId(report._id)
      setError('')

      const downloadUrl = report.doctorsNote?.downloadUrl

      if (!downloadUrl) {
        throw new Error("No doctor's note is available for this report.")
      }

      const url = downloadUrl.startsWith('http')
        ? downloadUrl
        : `${API_URL}${downloadUrl}`

      const response = await fetch(url, {
        credentials: 'include'
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || 'Failed to download the document.')
      }

      const blob = await response.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = objectUrl
      link.download = report.doctorsNote.originalName || 'doctors-note'
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(objectUrl)
    } catch (err) {
      setError(err.message || "Unable to download the doctor's note.")
    } finally {
      setDownloadingId('')
    }
  }

  const getTeacherName = report => {
    const teacher = report.teacher

    if (!teacher) return 'Unknown teacher'

    return `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() ||
      teacher.email ||
      'Unknown teacher'
  }

  const formatDate = value => {
    if (!value) return 'Not provided'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return value

    return date.toLocaleDateString('en-ZA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusStyle = status => {
    const styles = {
      Pending: { background: '#fff4d6', color: '#946200' },
      Reviewed: { background: '#e5efff', color: '#2457a7' },
      Approved: { background: '#e1f5e9', color: '#187443' },
      Declined: { background: '#fde8e8', color: '#b42318' }
    }

    return styles[status] || styles.Pending
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <Link to="/admin/school-management" style={styles.backLink}>
          ← Back to School Management
        </Link>

        <div style={styles.header}>
          <div>
            <p style={styles.eyebrow}>ADMINISTRATION</p>
            <h1 style={styles.heading}>Teacher Absence Reports</h1>
            <p style={styles.subtitle}>
              View submitted absence reports, supporting documents and
              manage report statuses.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchReports}
            disabled={loading}
            style={styles.refreshButton}
          >
            {loading ? 'Refreshing...' : '↻ Refresh reports'}
          </button>
        </div>

        <div style={styles.summaryCard}>
          <div>
            <span style={styles.summaryLabel}>Total reports</span>
            <strong style={styles.summaryNumber}>{reports.length}</strong>
          </div>
          <div>
            <span style={styles.summaryLabel}>Pending reports</span>
            <strong style={styles.summaryNumber}>
              {reports.filter(report => report.status === 'Pending').length}
            </strong>
          </div>
          <div>
            <span style={styles.summaryLabel}>Approved reports</span>
            <strong style={styles.summaryNumber}>
              {reports.filter(report => report.status === 'Approved').length}
            </strong>
          </div>
        </div>

        {error && <div style={styles.error}>{error}</div>}
        {success && <div style={styles.success}>{success}</div>}

        {loading ? (
          <div style={styles.message}>Loading teacher absence reports...</div>
        ) : reports.length === 0 ? (
          <div style={styles.empty}>
            <div style={{ fontSize: 36 }}>📋</div>
            <h3>No absence reports available</h3>
            <p>Teacher absence reports will appear here when submitted.</p>
          </div>
        ) : (
          <div style={styles.reportList}>
            {reports.map(report => (
              <div key={report._id} style={styles.reportCard}>
                <div style={styles.reportTop}>
                  <div>
                    <h3 style={styles.teacherName}>
                      {getTeacherName(report)}
                    </h3>
                    <p style={styles.teacherEmail}>
                      {report.teacher?.email || 'No email available'}
                    </p>
                  </div>

                  <span
                    style={{
                      ...styles.statusBadge,
                      ...getStatusStyle(report.status)
                    }}
                  >
                    {report.status || 'Pending'}
                  </span>
                </div>

                <div style={styles.reportInfo}>
                  <div>
                    <span style={styles.infoLabel}>Absence type</span>
                    <strong>{report.absenceType || report.type || 'Not specified'}</strong>
                  </div>

                  <div>
                    <span style={styles.infoLabel}>Start date</span>
                    <strong>
                      {formatDate(report.startDate || report.absenceStartDate)}
                    </strong>
                  </div>

                  <div>
                    <span style={styles.infoLabel}>End date</span>
                    <strong>
                      {formatDate(report.endDate || report.absenceEndDate)}
                    </strong>
                  </div>

                  <div>
                    <span style={styles.infoLabel}>Submitted</span>
                    <strong>{formatDate(report.createdAt)}</strong>
                  </div>
                </div>

                <div style={styles.actions}>
                  <button
                    type="button"
                    style={styles.detailsButton}
                    onClick={() =>
                      setSelectedReport(
                        selectedReport?._id === report._id ? null : report
                      )
                    }
                  >
                    {selectedReport?._id === report._id
                      ? 'Hide details'
                      : 'View details'}
                  </button>

                  {report.doctorsNote?.downloadUrl && (
                    <button
                      type="button"
                      style={styles.documentButton}
                      disabled={downloadingId === report._id}
                      onClick={() => downloadDoctorsNote(report)}
                    >
                      {downloadingId === report._id
                        ? 'Downloading...'
                        : "Download doctor's note"}
                    </button>
                  )}

                  <div style={styles.statusControl}>
                    <label style={styles.infoLabel} htmlFor={`status-${report._id}`}>
                      Update status
                    </label>
                    <select
                      id={`status-${report._id}`}
                      value={report.status || 'Pending'}
                      disabled={updatingId === report._id}
                      onChange={event =>
                        updateStatus(report._id, event.target.value)
                      }
                      style={styles.select}
                    >
                      {statuses.map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedReport?._id === report._id && (
                  <div style={styles.details}>
                    <h4>Report details</h4>

                    <p>
                      <strong>Reason for absence:</strong>{' '}
                      {report.reason || report.reasonForAbsence || 'Not provided'}
                    </p>

                    <p>
                      <strong>Additional notes:</strong>{' '}
                      {report.additionalNotes || report.notes || 'None provided'}
                    </p>

                    <p>
                      <strong>Reviewed by:</strong>{' '}
                      {report.reviewedBy
                        ? `${report.reviewedBy.firstName || ''} ${report.reviewedBy.lastName || ''}`.trim()
                        : 'Not yet reviewed'}
                    </p>

                    <p>
                      <strong>Review date:</strong>{' '}
                      {formatDate(report.reviewedAt)}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f6fa',
    padding: '32px 20px',
    fontFamily: 'Arial, sans-serif',
    color: '#26344d'
  },
  container: {
    maxWidth: '1150px',
    margin: '0 auto'
  },
  backLink: {
    display: 'inline-block',
    color: '#1B2A4A',
    textDecoration: 'none',
    fontWeight: 600,
    marginBottom: '25px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '20px',
    flexWrap: 'wrap',
    marginBottom: '25px'
  },
  eyebrow: {
    color: '#a17b32',
    fontSize: '12px',
    fontWeight: 700,
    letterSpacing: '2px',
    marginBottom: '8px'
  },
  heading: {
    color: '#1B2A4A',
    fontSize: '30px',
    margin: '0 0 8px'
  },
  subtitle: {
    color: '#68758a',
    margin: 0,
    lineHeight: 1.5
  },
  refreshButton: {
    background: '#1B2A4A',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 18px',
    cursor: 'pointer',
    fontWeight: 600
  },
  summaryCard: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '20px',
    background: '#fff',
    borderRadius: '12px',
    padding: '22px',
    marginBottom: '25px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.04)'
  },
  summaryLabel: {
    display: 'block',
    color: '#748096',
    fontSize: '13px',
    marginBottom: '8px'
  },
  summaryNumber: {
    display: 'block',
    color: '#1B2A4A',
    fontSize: '27px'
  },
  reportList: {
    display: 'grid',
    gap: '18px'
  },
  reportCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '22px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.04)'
  },
  reportTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '15px',
    flexWrap: 'wrap'
  },
  teacherName: {
    color: '#1B2A4A',
    margin: '0 0 5px',
    fontSize: '18px'
  },
  teacherEmail: {
    color: '#788397',
    fontSize: '13px',
    margin: 0
  },
  statusBadge: {
    padding: '7px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 700
  },
  reportInfo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: '18px',
    padding: '20px 0',
    marginTop: '12px',
    borderTop: '1px solid #edf0f5',
    borderBottom: '1px solid #edf0f5'
  },
  infoLabel: {
    display: 'block',
    color: '#7b8799',
    fontSize: '12px',
    marginBottom: '7px'
  },
  actions: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '12px',
    flexWrap: 'wrap',
    paddingTop: '18px'
  },
  detailsButton: {
    background: '#eef2f8',
    color: '#1B2A4A',
    border: 'none',
    borderRadius: '7px',
    padding: '10px 14px',
    cursor: 'pointer',
    fontWeight: 600
  },
  documentButton: {
    background: '#1B2A4A',
    color: '#fff',
    border: 'none',
    borderRadius: '7px',
    padding: '10px 14px',
    cursor: 'pointer',
    fontWeight: 600
  },
  statusControl: {
    minWidth: '150px'
  },
  select: {
    width: '100%',
    padding: '10px',
    border: '1px solid #d8deea',
    borderRadius: '7px',
    background: '#fff',
    color: '#26344d'
  },
  details: {
    background: '#f7f8fb',
    borderRadius: '8px',
    padding: '18px',
    marginTop: '18px',
    lineHeight: 1.7,
    overflowWrap: 'anywhere'
  },
  empty: {
    background: '#fff',
    borderRadius: '12px',
    padding: '55px 20px',
    textAlign: 'center',
    color: '#788397'
  },
  message: {
    background: '#fff',
    padding: '30px',
    borderRadius: '10px',
    textAlign: 'center'
  },
  error: {
    background: '#fde8e8',
    color: '#b42318',
    padding: '13px 16px',
    borderRadius: '8px',
    marginBottom: '18px'
  },
  success: {
    background: '#e1f5e9',
    color: '#187443',
    padding: '13px 16px',
    borderRadius: '8px',
    marginBottom: '18px'
  }
}

export default TeacherAbsenceReports
