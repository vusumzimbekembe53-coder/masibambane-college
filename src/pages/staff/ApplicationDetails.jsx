
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function ApplicationDetails() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [documentError, setDocumentError] = useState('')
  const [openingDocument, setOpeningDocument] = useState(null)
const [updatingStatus, setUpdatingStatus] = useState(false)
const [statusMessage, setStatusMessage] = useState('')
const [newStatus, setNewStatus] = useState('')
const [selectedDocuments, setSelectedDocuments] = useState([])
const [updatingDocuments, setUpdatingDocuments] = useState(false)
const [documentMessage, setDocumentMessage] = useState('')


  useEffect(() => {
    const fetchApplication = async () => {
      try {
        setLoading(true)
        setError('')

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

        const response = await fetch(`${API_URL}/api/admissions/${id}`, {
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to retrieve application.')
        }

       setApplication(data.application)
setSelectedDocuments(data.application.outstandingDocuments || [])

      } catch (err) {
        console.error('Application details error:', err)
        setError(err.message || 'Something went wrong.')

      } finally {
        setLoading(false)
      }
    }

    fetchApplication()
  }, [id, navigate])

  const formatDate = (date) => {
    if (!date) return 'Not provided'

    return new Date(date).toLocaleDateString('en-ZA', {
      day: '2-digit',
      month: 'long',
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

  const getDocumentName = (fieldName) => {
    const names = {
      birthCertificate: 'Birth Certificate',
      parentID: 'Parent / Guardian ID',
      schoolReport: 'School Report',
      proofOfResidence: 'Proof of Residence',
      transferCard: 'Transfer Card',
      clearanceLetter: 'Clearance Letter'
    }

    return names[fieldName] || fieldName
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 KB'
    return `${(bytes / 1024).toFixed(1)} KB`
  }


const handleStatusUpdate = async () => {
  if (!newStatus || newStatus === application.status) {
    setStatusMessage('Please select a different status.')
    return
  }

  try {
    setUpdatingStatus(true)
    setStatusMessage('')

    const response = await fetch(
      `${API_URL}/api/admissions/${id}/status`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update application status.')
    }

    setApplication(data.application)
    setNewStatus(data.application.status)
    setStatusMessage('Application status updated successfully.')

  } catch (err) {
    console.error('Status update error:', err)
    setStatusMessage(err.message || 'Something went wrong.')

  } finally {
    setUpdatingStatus(false)
  }
}


const handleOutstandingDocumentsUpdate = async () => {
  try {
    setUpdatingDocuments(true)
    setDocumentMessage('')

    const response = await fetch(
      `${API_URL}/api/admissions/${id}/outstanding-documents`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          outstandingDocuments: selectedDocuments
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update outstanding documents.')
    }

    setApplication(data.application)
    setSelectedDocuments(data.application.outstandingDocuments || [])
    setDocumentMessage('Outstanding documents updated successfully.')

  } catch (err) {
    console.error('Outstanding documents error:', err)
    setDocumentMessage(err.message || 'Something went wrong.')

  } finally {
    setUpdatingDocuments(false)
  }
}


  const handleDocumentAccess = async (index, download = false) => {
    try {
      setDocumentError('')
      setOpeningDocument(`${index}-${download ? 'download' : 'view'}`)

      const endpoint =
        `${API_URL}/api/admissions/${id}/documents/${index}` +
        (download ? '?download=true' : '')

      const response = await fetch(endpoint, {
        method: 'GET',
        credentials: 'include'
      })

      if (!response.ok) {
        let message = 'Unable to access this document.'

        try {
          const data = await response.json()
          message = data.message || message
        } catch {
          // Keep the default error message.
        }

        throw new Error(message)
      }

      const blob = await response.blob()
      const fileUrl = window.URL.createObjectURL(blob)

      if (download) {
        const link = document.createElement('a')
        link.href = fileUrl
        link.download = application.documents[index].originalName || 'document'
        document.body.appendChild(link)
        link.click()
        link.remove()

        window.URL.revokeObjectURL(fileUrl)
      } else {
        const openedWindow = window.open(fileUrl, '_blank', 'noopener,noreferrer')

        if (!openedWindow) {
          window.URL.revokeObjectURL(fileUrl)
          throw new Error('Your browser blocked the document window. Please allow pop-ups and try again.')
        }

        setTimeout(() => {
          window.URL.revokeObjectURL(fileUrl)
        }, 60000)
      }

    } catch (err) {
      console.error('Document access error:', err)
      setDocumentError(err.message || 'Unable to access document.')

    } finally {
      setOpeningDocument(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">Loading application details...</p>
      </div>
    )
  }

  if (error || !application) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-xl shadow-sm p-8 max-w-lg w-full text-center">
          <h2 className="text-xl font-bold text-red-600">
            Unable to load application
          </h2>

          <p className="text-gray-600 mt-3">
            {error || 'Application not found.'}
          </p>

          <button
            onClick={() => navigate('/admin/admissions')}
            className="mt-6 bg-[#1B2A4A] text-white px-5 py-2 rounded-lg"
          >
            Back to Admissions
          </button>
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
              Application Details
            </h1>

            <p className="text-sm text-gray-300 mt-1">
              Review learner admission information
            </p>
          </div>

          <button
            onClick={() => navigate('/admin/admissions')}
            className="bg-white text-[#1B2A4A] px-4 py-2 rounded-lg font-semibold hover:bg-gray-200"
          >
            Back to Admissions
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* Application Reference */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">
                Application Reference
              </p>

              <h2 className="text-2xl font-bold text-[#1B2A4A] mt-1">
                {application.referenceNumber}
              </h2>

              <p className="text-sm text-gray-500 mt-2">
                Submitted: {formatDate(application.createdAt)}
              </p>
            </div>

            <div>
              <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(application.status)}`}>
                {application.status}
              </span>
            </div>
          </div>
        </div>

        {/* Learner Information */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold text-[#1B2A4A] mb-5">
            Learner Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500">First Name</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.learner?.name || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Surname</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.learner?.surname || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Date of Birth</p>
              <p className="font-semibold text-gray-800 mt-1">
                {formatDate(application.learner?.dateOfBirth)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Gender</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.learner?.gender || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Applying for</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.learner?.grade || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Previous School</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.learner?.previousSchool || 'Not provided'}
              </p>
            </div>
          </div>
        </section>

        {/* Parent Information */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold text-[#1B2A4A] mb-5">
            Parent / Guardian Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500">First Name</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.parent?.name || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Surname</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.parent?.surname || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Relationship</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.parent?.relationship || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Phone Number</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.parent?.phone || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Email Address</p>
              <p className="font-semibold text-gray-800 mt-1 break-all">
                {application.parent?.email || 'Not provided'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Residential Address</p>
              <p className="font-semibold text-gray-800 mt-1">
                {application.parent?.address || 'Not provided'}
              </p>
            </div>
          </div>
        </section>

        {/* Additional Information */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold text-[#1B2A4A] mb-4">
            Additional Information
          </h2>

          <p className="text-gray-700 whitespace-pre-wrap">
            {application.additionalInfo || 'No additional information provided.'}
          </p>
        </section>

        {/* Uploaded Documents */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold text-[#1B2A4A] mb-5">
            Uploaded Documents
          </h2>

          {documentError && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">
              {documentError}
            </div>
          )}

          {application.documents?.length > 0 ? (
            <div className="space-y-4">
              {application.documents.map((document, index) => (
                <div
                  key={`${document.fileName}-${index}`}
                  className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-50 text-blue-700 p-3 rounded-lg text-xl">
                      📄
                    </div>

                    <div>
                      <p className="font-semibold text-gray-800">
                        {getDocumentName(document.fieldName)}
                      </p>

                      <p className="text-sm text-gray-500 break-all">
                        {document.originalName}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        {formatFileSize(document.fileSize)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleDocumentAccess(index, false)}
                      disabled={openingDocument !== null}
                      className="px-4 py-2 rounded-lg bg-[#1B2A4A] text-white text-sm font-medium hover:bg-[#263d68] disabled:opacity-50"
                    >
                      {openingDocument === `${index}-view` ? 'Opening...' : 'View'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDocumentAccess(index, true)}
                      disabled={openingDocument !== null}
                      className="px-4 py-2 rounded-lg border border-[#1B2A4A] text-[#1B2A4A] text-sm font-medium hover:bg-blue-50 disabled:opacity-50"
                    >
                      {openingDocument === `${index}-download` ? 'Downloading...' : 'Download'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No documents uploaded.
            </p>
          )}
        </section>

        
{/* Outstanding Documents */}
<section className="bg-white rounded-xl shadow-sm p-6 mb-6">

  <h2 className="text-xl font-bold text-[#1B2A4A] mb-4">
    Outstanding Documents
  </h2>

  <p className="text-sm text-gray-500 mb-5">
    Select the documents that the parent or guardian still needs to submit.
  </p>

  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

    {[
      { value: 'birthCertificate', label: 'Birth Certificate' },
      { value: 'parentID', label: 'Parent / Guardian ID' },
      { value: 'schoolReport', label: 'School Report' },
      { value: 'proofOfResidence', label: 'Proof of Residence' },
      { value: 'transferCard', label: 'Transfer Card' },
      { value: 'clearanceLetter', label: 'Clearance Letter' }
    ].map((document) => (

      <label
        key={document.value}
        className="flex items-center gap-3 border border-gray-200 rounded-lg p-4 cursor-pointer hover:bg-gray-50"
      >

        <input
          type="checkbox"
          checked={selectedDocuments.includes(document.value)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedDocuments(prev => [
                ...prev,
                document.value
              ])
            } else {
              setSelectedDocuments(prev =>
                prev.filter(item => item !== document.value)
              )
            }

            setDocumentMessage('')
          }}
          className="w-5 h-5 accent-[#1B2A4A]"
        />

        <span className="font-medium text-gray-700">
          {document.label}
        </span>

      </label>

    ))}

  </div>

  <button
    type="button"
    onClick={handleOutstandingDocumentsUpdate}
    disabled={updatingDocuments}
    className="mt-6 bg-[#1B2A4A] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#263d68] disabled:opacity-50"
  >
    {updatingDocuments ? 'Saving...' : 'Save Outstanding Documents'}
  </button>

  {documentMessage && (
    <p className={`mt-4 text-sm font-medium ${
      documentMessage.includes('successfully')
        ? 'text-green-700'
        : 'text-red-600'
    }`}>
      {documentMessage}
    </p>
  )}

  <div className="mt-6 border-t pt-5">

    <h3 className="font-semibold text-gray-800 mb-3">
      Current Outstanding Documents
    </h3>

    {application.outstandingDocuments?.length > 0 ? (

      <ul className="list-disc pl-6 space-y-2 text-red-600">
        {application.outstandingDocuments.map((document, index) => (
          <li key={index}>
            {getDocumentName(document)}
          </li>
        ))}
      </ul>

    ) : (

      <p className="text-green-700 font-medium">
        No outstanding documents recorded.
      </p>

    )}

  </div>

</section>


        {/* Application Review */}
        
{/* Application Review */}
<section className="bg-white rounded-xl shadow-sm p-6">
  <h2 className="text-xl font-bold text-[#1B2A4A] mb-4">
    Application Review
  </h2>

  <p className="text-sm text-gray-500 mb-5">
    Review the application and update its current status.
  </p>

  <div className="max-w-md">

    <label className="block text-sm font-medium text-gray-700 mb-2">
      Application Status
    </label>

    <select
      value={newStatus || application.status}
      onChange={(e) => {
        setNewStatus(e.target.value)
        setStatusMessage('')
      }}
      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <option value="Pending">Pending</option>
      <option value="Under Review">Under Review</option>
      <option value="Approved">Approved</option>
      <option value="Unsuccessful">Unsuccessful</option>
    </select>

    <button
      type="button"
      onClick={handleStatusUpdate}
      disabled={updatingStatus || !newStatus || newStatus === application.status}
      className="mt-4 bg-[#1B2A4A] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#263d68] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {updatingStatus ? 'Updating...' : 'Update Application Status'}
    </button>

    {statusMessage && (
      <p className={`mt-4 text-sm font-medium ${
        statusMessage.includes('successfully')
          ? 'text-green-700'
          : 'text-red-600'
      }`}>
        {statusMessage}
      </p>
    )}

  </div>
</section>


      </main>
    </div>
  )
}

export default ApplicationDetails
