
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Send,
  CheckCircle,
  Upload,
  FileText,
  X,
  Search
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function Apply() {
  const [formData, setFormData] = useState({
    learnerName: '',
    learnerSurname: '',
    dateOfBirth: '',
    gender: '',
    grade: '',
    previousSchool: '',
    parentName: '',
    parentSurname: '',
    relationship: '',
    phone: '',
    email: '',
    address: '',
    additionalInfo: ''
  })

  const [documents, setDocuments] = useState({
    birthCertificate: null,
    parentID: null,
    schoolReport: null,
    proofOfResidence: null,
    transferCard: null,
    clearanceLetter: null
  })

  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submissionError, setSubmissionError] = useState('')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [applicationStatus, setApplicationStatus] = useState('')

  const documentFields = [
    {
      name: 'birthCertificate',
      label: "Learner's Birth Certificate",
      required: true
    },
    {
      name: 'parentID',
      label: 'Parent / Guardian ID',
      required: true
    },
    {
      name: 'schoolReport',
      label: 'Latest School Report',
      required: true
    },
    {
      name: 'proofOfResidence',
      label: 'Proof of Residence',
      required: true
    },
    {
      name: 'transferCard',
      label: 'Transfer Card',
      required: false
    },
    {
      name: 'clearanceLetter',
      label: 'Previous School Clearance Letter',
      required: false
    }
  ]

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleDocumentChange = (e, documentName) => {
    const file = e.target.files[0]

    if (!file) return

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ]

    if (!allowedTypes.includes(file.type)) {
      setErrors(prev => ({
        ...prev,
        [documentName]: 'Only PDF, JPG and PNG files are allowed.'
      }))
      e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({
        ...prev,
        [documentName]: 'File size must not exceed 5 MB.'
      }))
      e.target.value = ''
      return
    }

    setDocuments(prev => ({
      ...prev,
      [documentName]: file
    }))

    setErrors(prev => ({
      ...prev,
      [documentName]: ''
    }))

    e.target.value = ''
  }

  const removeDocument = (documentName) => {
    setDocuments(prev => ({
      ...prev,
      [documentName]: null
    }))

    setErrors(prev => ({
      ...prev,
      [documentName]: ''
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return

    setLoading(true)
    setSubmissionError('')

    const submissionData = new FormData()

    Object.entries(formData).forEach(([key, value]) => {
      submissionData.append(key, value)
    })

    Object.entries(documents).forEach(([key, file]) => {
      if (file) {
        submissionData.append(key, file)
      }
    })

    try {
      const response = await fetch(
        `${API_URL}/api/admissions/apply`,
        {
          method: 'POST',
          body: submissionData
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.message || 'Application submission failed.'
        )
      }

      setReferenceNumber(result.referenceNumber)
      setApplicationStatus(result.status)
      setSubmitted(true)

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      })

    } catch (error) {
      setSubmissionError(
        error.message || 'Unable to submit application. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const selectedDocuments = Object.values(documents).filter(Boolean).length

  return (
    <div className="min-h-screen bg-[#F5F5F5]">

      {/* Header */}
      <section className="bg-[#1B2A4A] text-white py-16 px-6">
        <div className="max-w-5xl mx-auto">

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-gray-300 hover:text-[#D4A017] mb-8"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>

          <p className="text-[#D4A017] uppercase tracking-widest font-semibold mb-3">
            Admissions
          </p>

          <h1 className="text-4xl md:text-5xl font-bold mb-5">
            Online Application
          </h1>

          <p className="text-gray-300 text-lg max-w-2xl">
            Start your child's educational journey with Masibambane College.
            Complete the application form below.
          </p>

        </div>
      </section>

      {/* Application Section */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">

          {submitted ? (

            /* Successful Submission */
            <div className="bg-white rounded-xl shadow-sm p-6 md:p-10 text-center">

              <CheckCircle
                size={64}
                className="text-green-600 mx-auto mb-6"
              />

              <h2 className="text-3xl font-bold text-[#1B2A4A] mb-4">
                Application Submitted!
              </h2>

              <p className="text-gray-600 max-w-xl mx-auto mb-8">
                Your application has been received successfully.
                Please keep your reference number safe.
              </p>

              <div className="bg-[#F5F5F5] rounded-lg p-6 max-w-md mx-auto mb-8">

                <p className="text-sm text-gray-500 mb-2">
                  Your Application Reference Number
                </p>

                <h3 className="text-2xl font-bold text-[#1B2A4A] break-all">
                  {referenceNumber}
                </h3>

                <p className="mt-4 text-sm">
                  Application Status:{' '}
                  <strong>{applicationStatus}</strong>
                </p>

              </div>

              <p className="text-gray-500 text-sm mb-8">
                Keep this reference number for future application tracking.
              </p>

              <div className="flex flex-col sm:flex-row justify-center gap-4">

                <Link
                  to="/track-application"
                  className="inline-flex items-center justify-center gap-2 bg-[#D4A017] text-[#1B2A4A] px-8 py-3 rounded-md font-semibold hover:bg-[#1B2A4A] hover:text-white transition"
                >
                  <Search size={18} />
                  Track My Application
                </Link>

                <Link
                  to="/"
                  className="inline-block bg-[#1B2A4A] text-white px-8 py-3 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition"
                >
                  Return Home
                </Link>

              </div>

            </div>

          ) : (

            /* Application Form */
            <form
              onSubmit={handleSubmit}
              encType="multipart/form-data"
              className="bg-white rounded-xl shadow-sm p-6 md:p-10 space-y-10"
            >

              {/* 1. Learner Details */}
              <div>

                <h2 className="text-2xl font-bold text-[#1B2A4A] mb-2">
                  1. Learner Information
                </h2>

                <p className="text-gray-500 mb-6">
                  Please provide the learner's personal details.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Learner First Name *
                    </label>

                    <input
                      type="text"
                      name="learnerName"
                      value={formData.learnerName}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Learner Surname *
                    </label>

                    <input
                      type="text"
                      name="learnerSurname"
                      value={formData.learnerSurname}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Date of Birth *
                    </label>

                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Gender *
                    </label>

                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    >
                      <option value="">Select gender</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Grade Applying For *
                    </label>

                    <select
                      name="grade"
                      value={formData.grade}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    >
                      <option value="">Select grade</option>

                      {[
                        'Grade R',
                        ...Array.from(
                          { length: 12 },
                          (_, i) => `Grade ${i + 1}`
                        )
                      ].map(grade => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Previous School
                    </label>

                    <input
                      type="text"
                      name="previousSchool"
                      value={formData.previousSchool}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                </div>
              </div>

              <div className="border-t border-gray-200" />

              {/* 2. Document Upload */}
              <div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">

                  <div>
                    <h2 className="text-2xl font-bold text-[#1B2A4A] mb-2">
                      2. Supporting Documents
                    </h2>

                    <p className="text-gray-500">
                      Upload the documents supporting your application.
                    </p>
                  </div>

                  <div className="bg-[#F5F5F5] rounded-lg px-4 py-3">
                    <p className="text-sm font-semibold text-[#1B2A4A]">
                      {selectedDocuments} of 6 documents selected
                    </p>
                  </div>

                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">
                  <p className="text-sm text-blue-900">
                    You can submit your application without all documents
                    for now. Outstanding documents can be provided later
                    according to the school's admissions requirements.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  {documentFields.map(document => (

                    <div
                      key={document.name}
                      className="border border-gray-200 rounded-lg p-5"
                    >

                      <div className="flex items-start justify-between gap-3 mb-4">

                        <div>
                          <h3 className="font-semibold text-[#1B2A4A]">
                            {document.label}
                          </h3>

                          <p className="text-xs text-gray-500 mt-1">
                            {document.required
                              ? 'Requested document'
                              : 'Optional document'}
                          </p>
                        </div>

                        {document.required ? (
                          <span className="text-xs text-[#D4A017] font-semibold">
                            Requested
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">
                            Optional
                          </span>
                        )}

                      </div>

                      {documents[document.name] ? (

                        <div className="bg-gray-50 rounded-md p-3">

                          <div className="flex items-center gap-3">

                            <FileText
                              className="text-[#D4A017] shrink-0"
                              size={25}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#1B2A4A] truncate">
                                {documents[document.name].name}
                              </p>

                              <p className="text-xs text-gray-500">
                                {(documents[document.name].size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeDocument(document.name)}
                              className="text-red-500 hover:text-red-700"
                              aria-label="Remove document"
                            >
                              <X size={20} />
                            </button>

                          </div>

                          <label className="block mt-3 text-sm font-semibold text-[#1B2A4A] cursor-pointer hover:text-[#D4A017]">
                            Replace document

                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={e =>
                                handleDocumentChange(e, document.name)
                              }
                              className="hidden"
                            />
                          </label>

                        </div>

                      ) : (

                        <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-5 cursor-pointer hover:border-[#D4A017] hover:bg-[#FFFCF3] transition">

                          <Upload size={25} className="text-[#D4A017]" />

                          <span className="text-sm font-semibold text-[#1B2A4A]">
                            Choose Document
                          </span>

                          <span className="text-xs text-gray-500">
                            PDF, JPG or PNG · Max 5 MB
                          </span>

                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={e =>
                              handleDocumentChange(e, document.name)
                            }
                            className="hidden"
                          />

                        </label>

                      )}

                      {errors[document.name] && (
                        <p className="text-sm text-red-600 mt-2">
                          {errors[document.name]}
                        </p>
                      )}

                    </div>

                  ))}

                </div>

              </div>

              <div className="border-t border-gray-200" />

              {/* 3. Parent Details */}
              <div>

                <h2 className="text-2xl font-bold text-[#1B2A4A] mb-2">
                  3. Parent / Guardian Information
                </h2>

                <p className="text-gray-500 mb-6">
                  Please provide the contact details of the parent or guardian.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      First Name *
                    </label>

                    <input
                      type="text"
                      name="parentName"
                      value={formData.parentName}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Surname *
                    </label>

                    <input
                      type="text"
                      name="parentSurname"
                      value={formData.parentSurname}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Relationship to Learner *
                    </label>

                    <select
                      name="relationship"
                      value={formData.relationship}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    >
                      <option value="">Select relationship</option>
                      <option value="Mother">Mother</option>
                      <option value="Father">Father</option>
                      <option value="Guardian">Legal Guardian</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Phone Number *
                    </label>

                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Email Address *
                    </label>

                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#1B2A4A] mb-2">
                      Residential Address *
                    </label>

                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none"
                    />
                  </div>

                </div>
              </div>

              <div className="border-t border-gray-200" />

              {/* 4. Additional Information */}
              <div>

                <h2 className="text-2xl font-bold text-[#1B2A4A] mb-2">
                  4. Additional Information
                </h2>

                <p className="text-gray-500 mb-6">
                  Share any additional information that may assist the school.
                </p>

                <textarea
                  name="additionalInfo"
                  value={formData.additionalInfo}
                  onChange={handleChange}
                  rows="5"
                  placeholder="Additional information (optional)"
                  className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#D4A017] outline-none resize-none"
                />

              </div>

              {/* POPIA Notice */}
              <div className="bg-[#F5F5F5] p-5 rounded-lg">

                <h3 className="font-bold text-[#1B2A4A] mb-2">
                  Personal Information Notice
                </h3>

                <p className="text-sm text-gray-600 leading-relaxed">
                  The information and documents provided are intended
                  for admissions administration. Personal information
                  should be processed securely and in accordance with
                  applicable data protection requirements, including POPIA.
                </p>

              </div>

              {/* Submission Error */}
              {submissionError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-700">
                    {submissionError}
                  </p>
                </div>
              )}

              {/* Submit */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-5">

                <p className="text-sm text-gray-500">
                  Fields marked with * are required.
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-3 bg-[#1B2A4A] text-white px-8 py-4 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Submitting...' : 'Submit Application'}
                  <Send size={18} />
                </button>

              </div>

            </form>

          )}

          {/* Application Tracking - Outside the Form */}
          {!submitted && (
            <div className="mt-8 bg-white rounded-xl shadow-sm p-8 text-center">

              <div className="w-14 h-14 rounded-full bg-[#F5F5F5] flex items-center justify-center mx-auto mb-4">
                <Search size={26} className="text-[#D4A017]" />
              </div>

              <h3 className="text-xl font-bold text-[#1B2A4A] mb-2">
                Already submitted an application?
              </h3>

              <p className="text-gray-600 mb-5">
                You can check your application progress using your reference number.
              </p>

              <Link
                to="/track-application"
                className="inline-flex items-center justify-center gap-2 bg-[#1B2A4A] text-white px-7 py-3 rounded-lg font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition"
              >
                <Search size={18} />
                Track My Application
              </Link>

            </div>
          )}

        </div>
      </section>

    </div>
  )
}

export default Apply
