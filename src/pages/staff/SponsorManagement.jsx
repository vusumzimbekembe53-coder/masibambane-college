
import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const emptySponsor = {
  organizationName: '',
  contactPerson: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  sponsorshipType: 'Monetary',
  description: '',
  status: 'Prospective',
  isPublic: false,
  notes: ''
}

const emptyDonation = {
  donorName: '',
  donorEmail: '',
  donorPhone: '',
  donationType: 'Money',
  amount: '',
  description: '',
  paymentMethod: 'EFT',
  referenceNumber: '',
  status: 'Pending',
  sponsor: ''
}

function SponsorManagement() {
  const [activeTab, setActiveTab] = useState('sponsors')

  const [sponsors, setSponsors] = useState([])
  const [donations, setDonations] = useState([])
  const [enquiries, setEnquiries] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [sponsorForm, setSponsorForm] = useState(emptySponsor)
  const [donationForm, setDonationForm] = useState(emptyDonation)

  const [editingSponsor, setEditingSponsor] = useState(null)
  const [editingDonation, setEditingDonation] = useState(null)

  const [showSponsorForm, setShowSponsorForm] = useState(false)
  const [showDonationForm, setShowDonationForm] = useState(false)

  const [expandedEnquiry, setExpandedEnquiry] = useState(null)
  const [enquiryNotes, setEnquiryNotes] = useState({})
  const [enquiryResponses, setEnquiryResponses] = useState({})
  const [enquiryStatuses, setEnquiryStatuses] = useState({})

  // ================================
  // API REQUEST
  // ================================

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}/api/sponsors${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.')
    }

    return data
  }

  // ================================
  // LOAD ALL DATA
  // ================================

  const loadData = async () => {
    try {
      setError('')

      const [sponsorData, donationData, enquiryData] = await Promise.all([
        request('/sponsors'),
        request('/donations'),
        request('/enquiries')
      ])

      const loadedEnquiries = enquiryData.enquiries || []

      setSponsors(sponsorData.sponsors || [])
      setDonations(donationData.donations || [])
      setEnquiries(loadedEnquiries)

      setEnquiryNotes(
        Object.fromEntries(
          loadedEnquiries.map(item => [
            item._id,
            item.notes || ''
          ])
        )
      )

      setEnquiryStatuses(
        Object.fromEntries(
          loadedEnquiries.map(item => [
            item._id,
            item.status
          ])
        )
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // ================================
  // SPONSOR FUNCTIONS
  // ================================

  const handleSponsorSubmit = async (event) => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const path = editingSponsor
        ? `/sponsors/${editingSponsor}`
        : '/sponsors'

      await request(path, {
        method: editingSponsor ? 'PATCH' : 'POST',
        body: JSON.stringify(sponsorForm)
      })

      setSuccess(
        editingSponsor
          ? 'Sponsor updated successfully.'
          : 'Sponsor added successfully.'
      )

      setSponsorForm(emptySponsor)
      setEditingSponsor(null)
      setShowSponsorForm(false)

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const editSponsor = (sponsor) => {
    setSponsorForm({
      ...emptySponsor,
      ...sponsor
    })

    setEditingSponsor(sponsor._id)
    setShowSponsorForm(true)
    setActiveTab('sponsors')
  }

  const deleteSponsor = async (id) => {
    if (!window.confirm('Are you sure you want to delete this sponsor?')) {
      return
    }

    try {
      await request(`/sponsors/${id}`, {
        method: 'DELETE'
      })

      setSuccess('Sponsor deleted successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  // ================================
  // DONATION FUNCTIONS
  // ================================

  const handleDonationSubmit = async (event) => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const payload = {
        ...donationForm,
        amount: Number(donationForm.amount || 0),
        sponsor: donationForm.sponsor || null
      }

      const path = editingDonation
        ? `/donations/${editingDonation}`
        : '/donations'

      await request(path, {
        method: editingDonation ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      })

      setSuccess(
        editingDonation
          ? 'Donation updated successfully.'
          : 'Donation recorded successfully.'
      )

      setDonationForm(emptyDonation)
      setEditingDonation(null)
      setShowDonationForm(false)

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const editDonation = (donation) => {
    setDonationForm({
      ...emptyDonation,
      ...donation,
      sponsor: donation.sponsor?._id || '',
      amount: donation.amount ?? ''
    })

    setEditingDonation(donation._id)
    setShowDonationForm(true)
    setActiveTab('donations')
  }

  const deleteDonation = async (id) => {
    if (!window.confirm('Are you sure you want to delete this donation?')) {
      return
    }

    try {
      await request(`/donations/${id}`, {
        method: 'DELETE'
      })

      setSuccess('Donation deleted successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  // ================================
  // ENQUIRY FUNCTIONS
  // ================================

  const updateEnquiry = async (enquiry) => {
    const originalEnquiry = enquiries.find(
      item => item._id === enquiry._id
    )

    const newStatus =
      enquiryStatuses[enquiry._id] ?? enquiry.status

    const statusChanged =
      newStatus !== originalEnquiry?.status

    const messageDraft =
      enquiryResponses[enquiry._id] || ''

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await request(`/enquiries/${enquiry._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          notes: enquiryNotes[enquiry._id] || '',
          responseMessage: statusChanged
            ? messageDraft
            : ''
        })
      })

      if (statusChanged) {
        setEnquiryResponses(previous => ({
          ...previous,
          [enquiry._id]: ''
        }))
      }

      setSuccess(
        statusChanged
          ? 'Enquiry updated successfully. The sponsor status notification has been processed.'
          : 'Enquiry review saved successfully.'
      )

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const changeEnquiryStatus = (id, status) => {
    setEnquiryStatuses(previous => ({
      ...previous,
      [id]: status
    }))
  }

  const convertEnquiry = async (enquiry) => {
    if (
      !window.confirm(
        `Convert ${enquiry.organizationName} into an official sponsor record?`
      )
    ) {
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const data = await request(`/enquiries/${enquiry._id}/convert`, {
        method: 'POST'
      })

      setSuccess(
        data.message || 'Enquiry converted into a sponsor successfully.'
      )

      await loadData()
      setActiveTab('sponsors')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ================================
  // HELPERS
  // ================================

  const money = (amount) =>
    new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount || 0)

  const date = (value) => {
    if (!value) return '—'

    return new Date(value).toLocaleDateString('en-ZA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const statusStyle = (status) => {
    const styles = {
      New: 'bg-blue-100 text-blue-800',
      Contacted: 'bg-yellow-100 text-yellow-800',
      Approved: 'bg-green-100 text-green-800',
      Declined: 'bg-red-100 text-red-800'
    }

    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const receivedMoney = donations
    .filter(item =>
      item.status !== 'Cancelled' &&
      item.donationType === 'Money'
    )
    .reduce((total, item) => total + Number(item.amount || 0), 0)

  const newEnquiries = enquiries.filter(
    item => item.status === 'New'
  ).length

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600">
        Loading sponsors, donations and enquiries...
      </div>
    )
  }

  // ================================
  // PAGE
  // ================================

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
              Sponsors & Donations
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              Manage school sponsors, donations and partnership enquiries.
            </p>
          </div>

          <a
            href="/admin/dashboard"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to Dashboard
          </a>
        </div>

        {/* MESSAGES */}

        {error && (
          <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* SUMMARY CARDS */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Sponsors</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {sponsors.length}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Donations</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {donations.length}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Received Money Donations</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {money(receivedMoney)}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">New Sponsor Enquiries</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {newEnquiries}
            </p>
          </div>

        </div>

        {/* TABS */}

        <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200">

          <button
            onClick={() => setActiveTab('sponsors')}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${
              activeTab === 'sponsors'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-gray-500'
            }`}
          >
            Sponsors
          </button>

          <button
            onClick={() => setActiveTab('donations')}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${
              activeTab === 'donations'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-gray-500'
            }`}
          >
            Donations
          </button>

          <button
            onClick={() => setActiveTab('enquiries')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
              activeTab === 'enquiries'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-gray-500'
            }`}
          >
            Sponsor Enquiries

            {newEnquiries > 0 && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                {newEnquiries}
              </span>
            )}
          </button>

        </div>

        {/* ================================= */}
        {/* SPONSORS TAB */}
        {/* ================================= */}

        {activeTab === 'sponsors' && (
          <section className="rounded-xl bg-white p-5 shadow-sm">

            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-lg font-bold text-gray-900">
                Sponsor Records
              </h2>

              <button
                onClick={() => {
                  setSponsorForm(emptySponsor)
                  setEditingSponsor(null)
                  setShowSponsorForm(!showSponsorForm)
                }}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {showSponsorForm ? 'Close Form' : '+ Add Sponsor'}
              </button>
            </div>

            {showSponsorForm && (
              <form
                onSubmit={handleSponsorSubmit}
                className="mb-8 grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 md:grid-cols-2"
              >
                <input
                  required
                  placeholder="Organization name *"
                  value={sponsorForm.organizationName}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    organizationName: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  placeholder="Contact person"
                  value={sponsorForm.contactPerson}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    contactPerson: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  type="email"
                  placeholder="Email"
                  value={sponsorForm.email}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    email: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  placeholder="Phone"
                  value={sponsorForm.phone}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    phone: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  placeholder="Website"
                  value={sponsorForm.website}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    website: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  placeholder="Address"
                  value={sponsorForm.address}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    address: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <select
                  value={sponsorForm.sponsorshipType}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    sponsorshipType: e.target.value
                  })}
                  className="rounded-lg border p-3"
                >
                  {['Monetary', 'Goods', 'Services', 'Mixed', 'Other'].map(value => (
                    <option key={value}>{value}</option>
                  ))}
                </select>

                <select
                  value={sponsorForm.status}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    status: e.target.value
                  })}
                  className="rounded-lg border p-3"
                >
                  {['Prospective', 'Active', 'Inactive'].map(value => (
                    <option key={value}>{value}</option>
                  ))}
                </select>

                <textarea
                  placeholder="Description"
                  value={sponsorForm.description}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    description: e.target.value
                  })}
                  className="rounded-lg border p-3 md:col-span-2"
                  rows="3"
                />

                <textarea
                  placeholder="Internal notes"
                  value={sponsorForm.notes}
                  onChange={e => setSponsorForm({
                    ...sponsorForm,
                    notes: e.target.value
                  })}
                  className="rounded-lg border p-3 md:col-span-2"
                  rows="2"
                />

                <label className="flex items-center gap-2 text-sm text-gray-700 md:col-span-2">
                  <input
                    type="checkbox"
                    checked={sponsorForm.isPublic}
                    onChange={e => setSponsorForm({
                      ...sponsorForm,
                      isPublic: e.target.checked
                    })}
                  />
                  Show this sponsor on the public website
                </label>

                <button
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50 md:col-span-2"
                >
                  {saving
                    ? 'Saving...'
                    : editingSponsor
                      ? 'Update Sponsor'
                      : 'Save Sponsor'}
                </button>
              </form>
            )}

            {sponsors.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
                No sponsors have been added yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="p-3">Organization</th>
                      <th className="p-3">Contact</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Public</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sponsors.map(sponsor => (
                      <tr key={sponsor._id} className="border-t">
                        <td className="p-3 font-semibold">
                          {sponsor.organizationName}
                        </td>

                        <td className="p-3">
                          {sponsor.contactPerson || sponsor.email || '—'}
                        </td>

                        <td className="p-3">{sponsor.sponsorshipType}</td>
                        <td className="p-3">{sponsor.status}</td>
                        <td className="p-3">{sponsor.isPublic ? 'Yes' : 'No'}</td>

                        <td className="p-3">
                          <div className="flex gap-3">
                            <button
                              onClick={() => editSponsor(sponsor)}
                              className="font-semibold text-blue-700"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => deleteSponsor(sponsor._id)}
                              className="font-semibold text-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </section>
        )}

        {/* ================================= */}
        {/* DONATIONS TAB */}
        {/* ================================= */}

        {activeTab === 'donations' && (
          <section className="rounded-xl bg-white p-5 shadow-sm">

            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-lg font-bold text-gray-900">
                Donation Records
              </h2>

              <button
                onClick={() => {
                  setDonationForm(emptyDonation)
                  setEditingDonation(null)
                  setShowDonationForm(!showDonationForm)
                }}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {showDonationForm ? 'Close Form' : '+ Record Donation'}
              </button>
            </div>

            {showDonationForm && (
              <form
                onSubmit={handleDonationSubmit}
                className="mb-8 grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 md:grid-cols-2"
              >
                <input
                  required
                  placeholder="Donor name *"
                  value={donationForm.donorName}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    donorName: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  type="email"
                  placeholder="Donor email"
                  value={donationForm.donorEmail}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    donorEmail: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <input
                  placeholder="Donor phone"
                  value={donationForm.donorPhone}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    donorPhone: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <select
                  value={donationForm.donationType}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    donationType: e.target.value
                  })}
                  className="rounded-lg border p-3"
                >
                  {['Money', 'Goods', 'Services', 'Other'].map(value => (
                    <option key={value}>{value}</option>
                  ))}
                </select>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Amount (R)"
                  value={donationForm.amount}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    amount: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <select
                  value={donationForm.paymentMethod}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    paymentMethod: e.target.value
                  })}
                  className="rounded-lg border p-3"
                >
                  {['Cash', 'EFT', 'Bank Transfer', 'Other', 'Not Applicable'].map(value => (
                    <option key={value}>{value}</option>
                  ))}
                </select>

                <select
                  value={donationForm.sponsor}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    sponsor: e.target.value
                  })}
                  className="rounded-lg border p-3"
                >
                  <option value="">No linked sponsor</option>

                  {sponsors.map(sponsor => (
                    <option key={sponsor._id} value={sponsor._id}>
                      {sponsor.organizationName}
                    </option>
                  ))}
                </select>

                <input
                  placeholder="Payment reference"
                  value={donationForm.referenceNumber}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    referenceNumber: e.target.value
                  })}
                  className="rounded-lg border p-3"
                />

                <select
                  value={donationForm.status}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    status: e.target.value
                  })}
                  className="rounded-lg border p-3"
                >
                  {['Pending', 'Received', 'Acknowledged', 'Cancelled'].map(value => (
                    <option key={value}>{value}</option>
                  ))}
                </select>

                <textarea
                  required
                  placeholder="Donation description *"
                  value={donationForm.description}
                  onChange={e => setDonationForm({
                    ...donationForm,
                    description: e.target.value
                  })}
                  className="rounded-lg border p-3 md:col-span-2"
                  rows="3"
                />

                <button
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50 md:col-span-2"
                >
                  {saving
                    ? 'Saving...'
                    : editingDonation
                      ? 'Update Donation'
                      : 'Save Donation'}
                </button>
              </form>
            )}

            {donations.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
                No donations have been recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="p-3">Donor</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {donations.map(donation => (
                      <tr key={donation._id} className="border-t">
                        <td className="p-3 font-semibold">
                          {donation.donorName}
                        </td>

                        <td className="p-3">{donation.donationType}</td>
                        <td className="p-3">{donation.description}</td>

                        <td className="p-3">
                          {donation.donationType === 'Money'
                            ? money(donation.amount)
                            : '—'}
                        </td>

                        <td className="p-3">{donation.status}</td>

                        <td className="p-3">
                          {date(donation.donationDate)}
                        </td>

                        <td className="p-3">
                          <div className="flex gap-3">
                            <button
                              onClick={() => editDonation(donation)}
                              className="font-semibold text-blue-700"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => deleteDonation(donation._id)}
                              className="font-semibold text-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </section>
        )}

        {/* ================================= */}
        {/* SPONSOR ENQUIRIES TAB */}
        {/* ================================= */}

        {activeTab === 'enquiries' && (
          <section className="rounded-xl bg-white p-5 shadow-sm">

            <div className="mb-6">
              <h2 className="text-lg font-bold text-gray-900">
                Partnership Enquiries
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Review submissions received through the public Partner With Us page.
              </p>
            </div>

            {enquiries.length === 0 ? (
              <div className="rounded-lg bg-gray-50 p-8 text-center">
                <h3 className="font-semibold text-gray-800">
                  No partnership enquiries yet
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  New submissions from the public website will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-5">

                {enquiries.map(enquiry => (
                  <div
                    key={enquiry._id}
                    className="overflow-hidden rounded-xl border border-gray-200"
                  >

                    {/* ENQUIRY HEADER */}

                    <div className="flex flex-col justify-between gap-4 bg-gray-50 p-5 sm:flex-row sm:items-center">

                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          {enquiry.organizationName}
                        </h3>

                        <p className="mt-1 text-sm text-gray-600">
                          {enquiry.contactPerson} · {enquiry.email}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Submitted: {date(enquiry.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">

                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(enquiry.status)}`}>
                          {enquiry.status}
                        </span>

                        <button
                          onClick={() =>
                            setExpandedEnquiry(
                              expandedEnquiry === enquiry._id
                                ? null
                                : enquiry._id
                            )
                          }
                          className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          {expandedEnquiry === enquiry._id
                            ? 'Close Details'
                            : 'Review Enquiry'}
                        </button>

                      </div>
                    </div>

                    {/* ENQUIRY DETAILS */}

                    {expandedEnquiry === enquiry._id && (
                      <div className="space-y-5 p-5">

                        <div className="grid gap-5 sm:grid-cols-2">

                          <div>
                            <p className="text-xs font-semibold uppercase text-gray-500">
                              Organisation
                            </p>
                            <p className="mt-1 font-medium text-gray-900">
                              {enquiry.organizationName}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase text-gray-500">
                              Contact Person
                            </p>
                            <p className="mt-1 font-medium text-gray-900">
                              {enquiry.contactPerson}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase text-gray-500">
                              Email Address
                            </p>
                            <a
                              href={`mailto:${enquiry.email}`}
                              className="mt-1 block font-medium text-blue-700 hover:underline"
                            >
                              {enquiry.email}
                            </a>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase text-gray-500">
                              Telephone
                            </p>
                            <p className="mt-1 font-medium text-gray-900">
                              {enquiry.phone || 'Not provided'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase text-gray-500">
                              Sponsorship Type
                            </p>
                            <p className="mt-1 font-medium text-gray-900">
                              {enquiry.sponsorshipType}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase text-gray-500">
                              Submission Date
                            </p>
                            <p className="mt-1 font-medium text-gray-900">
                              {date(enquiry.createdAt)}
                            </p>
                          </div>

                        </div>

                        <div className="rounded-lg bg-blue-50 p-4">
                          <h4 className="mb-2 font-bold text-gray-900">
                            Proposed Contribution
                          </h4>

                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                            {enquiry.contributionDescription}
                          </p>
                        </div>

                        <div>
                          <h4 className="mb-2 font-bold text-gray-900">
                            Additional Message
                          </h4>

                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                            {enquiry.message || 'No additional message provided.'}
                          </p>
                        </div>

                        {/* STATUS AND INTERNAL NOTES */}

                        <div className="grid gap-5 border-t border-gray-200 pt-5 md:grid-cols-2">

                          <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                              Enquiry Status
                            </label>

                            <select
                              value={enquiryStatuses[enquiry._id] ?? enquiry.status}
                              onChange={e =>
                                changeEnquiryStatus(
                                  enquiry._id,
                                  e.target.value
                                )
                              }
                              disabled={Boolean(enquiry.convertedSponsor)}
                              className="w-full rounded-lg border border-gray-300 bg-white p-3"
                            >
                              {['New', 'Contacted', 'Approved', 'Declined'].map(status => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                              Internal Admin Notes
                            </label>

                            <textarea
                              rows="3"
                              value={enquiryNotes[enquiry._id] ?? ''}
                              onChange={e =>
                                setEnquiryNotes(previous => ({
                                  ...previous,
                                  [enquiry._id]: e.target.value
                                }))
                              }
                              placeholder="Add private notes about this enquiry..."
                              className="w-full rounded-lg border border-gray-300 p-3"
                            />

                            <p className="mt-1 text-xs text-gray-500">
                              Private notes are only visible to authorised staff.
                            </p>
                          </div>

                        </div>

                        {/* LAST MESSAGE SENT - READ ONLY */}

                        {enquiry.responseMessage && (
                          <div className="rounded-xl border border-green-200 bg-green-50 p-5">
                            <div className="mb-2 flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-green-700">
                                ✓
                              </span>

                              <h4 className="font-bold text-green-900">
                                Last Message Sent to Sponsor
                              </h4>
                            </div>

                            <p className="whitespace-pre-wrap rounded-lg border border-green-100 bg-white p-4 text-sm leading-relaxed text-gray-700">
                              {enquiry.responseMessage}
                            </p>

                            <p className="mt-2 text-xs text-green-800">
                              This is the previously saved sponsor message. It is read-only and will not be sent again unless you write a new message and change the enquiry status.
                            </p>
                          </div>
                        )}

                        {/* NEW MESSAGE EDITOR */}

                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                          <h4 className="font-bold text-gray-900">
                            New Message to Sponsor
                          </h4>

                          <p className="mb-3 mt-1 text-sm text-gray-600">
                            Write a new message here when changing the enquiry status. After a successful update, this editor will clear and the saved message will appear above.
                          </p>

                          <textarea
                            rows="4"
                            maxLength={3000}
                            value={enquiryResponses[enquiry._id] ?? ''}
                            onChange={e =>
                              setEnquiryResponses(previous => ({
                                ...previous,
                                [enquiry._id]: e.target.value
                              }))
                            }
                            placeholder="Dear sponsor, thank you for your interest in partnering with Masibambane College..."
                            className="w-full rounded-lg border border-gray-300 bg-white p-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                          />

                          <p className="mt-1 text-right text-xs text-gray-500">
                            {(enquiryResponses[enquiry._id] || '').length}/3000 characters
                          </p>

                          <p className="mt-2 text-xs text-gray-600">
                            A sponsor email is triggered when you change the enquiry status and save. Saving private notes without changing the status will not send an email.
                          </p>
                        </div>

                        {/* ACTIONS */}

                        <div className="flex flex-wrap items-center gap-3">

                          <button
                            onClick={() => updateEnquiry(enquiry)}
                            disabled={saving || Boolean(enquiry.convertedSponsor)}
                            className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                          >
                            {saving ? 'Saving...' : 'Save Review & Send Update'}
                          </button>

                          {(
                            enquiryStatuses[enquiry._id] ?? enquiry.status
                          ) === 'Approved' && !enquiry.convertedSponsor && (
                            <button
                              onClick={() => convertEnquiry({
                                ...enquiry,
                                status: enquiryStatuses[enquiry._id] ?? enquiry.status
                              })}
                              disabled={saving}
                              className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                            >
                              Convert to Sponsor
                            </button>
                          )}

                          {enquiry.convertedSponsor && (
                            <span className="rounded-lg bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
                              Converted to sponsor successfully
                            </span>
                          )}

                        </div>

                        {enquiry.convertedSponsor && (
                          <p className="text-xs text-gray-500">
                            This enquiry has already been converted into an official sponsor record.
                          </p>
                        )}

                      </div>
                    )}

                  </div>
                ))}

              </div>
            )}

          </section>
        )}

      </div>
    </div>
  )
}

export default SponsorManagement
