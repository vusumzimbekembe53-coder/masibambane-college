
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Search,
  Mail,
  ShieldCheck,
  Clock,
  FileText,
  LogOut
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function TrackApplication() {
  const [referenceNumber, setReferenceNumber] = useState('')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('details')
  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const requestOTP = async (e) => {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/tracking/request-verification`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            referenceNumber,
            email
          }),
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to process your request.')
      }

      setMessage(data.message)
      setStep('otp')

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = async (e) => {
    e.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/tracking/verify-otp`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            referenceNumber,
            email,
            otp
          }),
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Verification failed.')
      }

      // Retrieve application details using the protected session cookie.
      await fetchApplicationStatus()

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchApplicationStatus = async () => {
    const response = await fetch(
      `${API_URL}/api/tracking/status`,
      {
        method: 'GET',
        credentials: 'include'
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.message || 'Unable to retrieve application status.'
      )
    }

    setApplication(data.application)
    setStep('result')
  }

  const endTrackingSession = async () => {
    setLoading(true)

    try {
      await fetch(
        `${API_URL}/api/tracking/logout`,
        {
          method: 'POST',
          credentials: 'include'
        }
      )
    } catch (err) {
      console.error('Unable to end tracking session:', err)
    } finally {
      resetTracking()
      setLoading(false)
    }
  }

  const resetTracking = () => {
    setReferenceNumber('')
    setEmail('')
    setOtp('')
    setApplication(null)
    setStep('details')
    setMessage('')
    setError('')
  }

  const statusColors = {
    Pending: 'bg-amber-100 text-amber-800',
    'Under Review': 'bg-blue-100 text-blue-800',
    Approved: 'bg-green-100 text-green-800',
    Unsuccessful: 'bg-gray-200 text-gray-700'
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5] py-16 px-6">
      <div className="max-w-2xl mx-auto">

        <Link
          to="/apply"
          className="inline-flex items-center gap-2 text-[#1B2A4A] font-medium mb-8 hover:text-[#D4A017]"
        >
          <ArrowLeft size={18} />
          Back to Admissions
        </Link>

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">

          {/* Header */}
          <div className="bg-[#1B2A4A] text-white p-8 text-center">

            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search size={30} className="text-[#D4A017]" />
            </div>

            <h1 className="text-3xl font-bold mb-2">
              Track Your Application
            </h1>

            <p className="text-gray-200">
              Check the progress of your Masibambane College application.
            </p>

          </div>

          <div className="p-8">

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
                {error}
              </div>
            )}

            {/* Message */}
            {message && (
              <div className="bg-blue-50 border border-blue-200 text-blue-700 p-4 rounded-lg mb-6">
                {message}
              </div>
            )}

            {/* Step 1: Application Details */}
            {step === 'details' && (

              <form onSubmit={requestOTP} className="space-y-5">

                <div>
                  <label className="block font-semibold text-gray-700 mb-2">
                    Application Reference Number
                  </label>

                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g. MAS-2026-XXXXXXXX"
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-2">
                    Parent/Guardian Email Address
                  </label>

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter registered email address"
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  />
                </div>

                <div className="bg-blue-50 p-4 rounded-lg flex gap-3 text-sm text-blue-800">
                  <ShieldCheck size={22} className="shrink-0" />

                  <p>
                    A verification code will be sent to the email address
                    registered with your application.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1B2A4A] text-white py-3 rounded-lg font-semibold hover:bg-[#D4A017] transition disabled:opacity-50"
                >
                  {loading ? 'Sending...' : 'Send Verification Code'}
                </button>

              </form>
            )}

            {/* Step 2: OTP Verification */}
            {step === 'otp' && (

              <form onSubmit={verifyOTP} className="space-y-5">

                <div className="text-center mb-6">

                  <Mail
                    size={42}
                    className="mx-auto text-[#D4A017] mb-3"
                  />

                  <h2 className="text-xl font-bold text-[#1B2A4A]">
                    Verify Your Email
                  </h2>

                  <p className="text-gray-600 mt-2">
                    Enter the six-digit code sent to your registered email.
                  </p>

                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-2">
                    Verification Code
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        e.target.value.replace(/\D/g, '').slice(0, 6)
                      )
                    }
                    placeholder="000000"
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-4 text-center text-3xl tracking-[12px] font-bold focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full bg-[#1B2A4A] text-white py-3 rounded-lg font-semibold hover:bg-[#D4A017] transition disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify and Track Application'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('details')
                    setOtp('')
                    setError('')
                    setMessage('')
                  }}
                  className="w-full text-[#1B2A4A] font-medium hover:text-[#D4A017]"
                >
                  Go Back
                </button>

              </form>
            )}

            {/* Step 3: Application Results */}
            {step === 'result' && application && (

              <div className="space-y-6">

                <div className="text-center">

                  <ShieldCheck
                    size={48}
                    className="mx-auto text-green-600 mb-3"
                  />

                  <h2 className="text-2xl font-bold text-[#1B2A4A]">
                    Application Found
                  </h2>

                  <p className="text-gray-600 mt-2">
                    Your application details are available below.
                  </p>

                </div>

                {/* Reference */}
                <div className="bg-gray-50 rounded-xl p-5">

                  <p className="text-sm text-gray-500 mb-1">
                    Reference Number
                  </p>

                  <p className="font-bold text-[#1B2A4A] break-all">
                    {application.referenceNumber}
                  </p>

                </div>

                {/* Status */}
                <div className="border rounded-xl p-5">

                  <div className="flex items-center gap-3 mb-4">

                    <Clock className="text-[#D4A017]" />

                    <h3 className="font-bold text-[#1B2A4A]">
                      Application Status
                    </h3>

                  </div>

                  <span
                    className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                      statusColors[application.status] ||
                      'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {application.status}
                  </span>

                </div>

                {/* Outstanding Documents */}
                <div className="border rounded-xl p-5">

                  <div className="flex items-center gap-3 mb-4">

                    <FileText className="text-[#D4A017]" />

                    <h3 className="font-bold text-[#1B2A4A]">
                      Outstanding Documents
                    </h3>

                  </div>

                  {application.outstandingDocuments?.length > 0 ? (

                    <ul className="list-disc pl-5 space-y-2 text-gray-600">
                      {application.outstandingDocuments.map((document, index) => (
                        <li key={index}>{document}</li>
                      ))}
                    </ul>

                  ) : (

                    <p className="text-gray-600">
                      No outstanding documents have been recorded.
                    </p>

                  )}

                </div>

                {/* Submission Date */}
                <div className="text-sm text-gray-500">
                  Submitted:{' '}
                  {new Date(application.submittedAt).toLocaleDateString('en-ZA')}
                </div>

                {/* End Session */}
                <button
                  type="button"
                  onClick={endTrackingSession}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 border border-[#1B2A4A] text-[#1B2A4A] py-3 rounded-lg font-semibold hover:bg-[#1B2A4A] hover:text-white transition disabled:opacity-50"
                >
                  <LogOut size={18} />
                  {loading ? 'Please wait...' : 'Finish Tracking'}
                </button>

              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}

export default TrackApplication
