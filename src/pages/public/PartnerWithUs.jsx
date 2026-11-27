
import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function PartnerWithUs() {
  const [formData, setFormData] = useState({
    organizationName: '',
    contactPerson: '',
    email: '',
    phone: '',
    sponsorshipType: '',
    contributionDescription: '',
    message: ''
  })

  const [sponsors, setSponsors] = useState([])
  const [loadingSponsors, setLoadingSponsors] = useState(true)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  // Load approved public sponsors
  useEffect(() => {
    const fetchSponsors = async () => {
      try {
        const response = await fetch(`${API_URL}/api/sponsors/public`)

        if (!response.ok) {
          throw new Error('Unable to load sponsors.')
        }

        const data = await response.json()
        setSponsors(Array.isArray(data.sponsors) ? data.sponsors : [])
      } catch (err) {
        console.error('Public sponsors error:', err.message)
      } finally {
        setLoadingSponsors(false)
      }
    }

    fetchSponsors()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`${API_URL}/api/sponsors/enquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit your enquiry.')
      }

      setSuccess(
        data.message ||
        'Your partnership enquiry has been submitted successfully.'
      )

      setFormData({
        organizationName: '',
        contactPerson: '',
        email: '',
        phone: '',
        sponsorshipType: '',
        contributionDescription: '',
        message: ''
      })

    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getWebsiteUrl = (website) => {
    if (!website) return ''

    return website.startsWith('http://') || website.startsWith('https://')
      ? website
      : `https://${website}`
  }

  return (
    <main className="bg-white">

      {/* HERO SECTION */}
      <section className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 px-6 py-24 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="mb-4 font-semibold uppercase tracking-[0.2em] text-yellow-400">
              Partnership Opportunities
            </p>

            <h1 className="mb-6 text-4xl font-bold leading-tight md:text-6xl">
              Partner With Masibambane College
            </h1>

            <p className="mb-8 text-lg leading-relaxed text-blue-100">
              Help us create opportunities, strengthen education and build
              a brighter future for our learners. We welcome organisations,
              businesses and individuals who share our commitment to education.
            </p>

            <a
              href="#partnership-enquiry"
              className="inline-block rounded-lg bg-yellow-400 px-8 py-4 font-bold text-blue-950 transition hover:bg-yellow-300"
            >
              Become a Partner
            </a>
          </div>
        </div>
      </section>

      {/* WHY PARTNER WITH US */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="mb-3 font-semibold uppercase tracking-wider text-blue-800">
              Make a Difference
            </p>

            <h2 className="mb-5 text-3xl font-bold text-gray-900 md:text-4xl">
              Why Partner With Us?
            </h2>

            <p className="leading-relaxed text-gray-600">
              Partnerships help schools create better learning environments
              and provide learners with resources and opportunities that
              support their development.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200 p-8 shadow-sm">
              <div className="mb-5 text-4xl">📚</div>
              <h3 className="mb-3 text-xl font-bold text-gray-900">
                Support Education
              </h3>
              <p className="leading-relaxed text-gray-600">
                Help provide books, stationery and educational materials
                that support teaching and learning.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 p-8 shadow-sm">
              <div className="mb-5 text-4xl">🌱</div>
              <h3 className="mb-3 text-xl font-bold text-gray-900">
                Create Opportunities
              </h3>
              <p className="leading-relaxed text-gray-600">
                Support sports, extracurricular activities and programmes
                that help learners develop their abilities.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 p-8 shadow-sm">
              <div className="mb-5 text-4xl">🏫</div>
              <h3 className="mb-3 text-xl font-bold text-gray-900">
                Develop Our School
              </h3>
              <p className="leading-relaxed text-gray-600">
                Contribute towards technology, facilities and improvements
                that strengthen the school environment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* OUR APPROVED PARTNERS */}
      {!loadingSponsors && sponsors.length > 0 && (
        <section className="bg-blue-50 px-6 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <p className="mb-3 font-semibold uppercase tracking-wider text-blue-800">
                Growing Together
              </p>

              <h2 className="mb-5 text-3xl font-bold text-gray-900 md:text-4xl">
                Our Partners
              </h2>

              <p className="leading-relaxed text-gray-600">
                We appreciate the organisations and individuals who support
                Masibambane College and contribute towards our learners' future.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {sponsors.map((sponsor) => (
                <div
                  key={sponsor._id}
                  className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-blue-950 text-2xl text-white">
                    🤝
                  </div>

                  <h3 className="mb-3 text-xl font-bold text-gray-900">
                    {sponsor.organizationName}
                  </h3>

                  {sponsor.sponsorshipType && (
                    <p className="mb-3 text-sm font-semibold text-blue-800">
                      {sponsor.sponsorshipType === 'Monetary'
                        ? 'Financial Contribution'
                        : sponsor.sponsorshipType === 'Goods'
                          ? 'Goods and Resources'
                          : sponsor.sponsorshipType === 'Services'
                            ? 'Professional Services'
                            : sponsor.sponsorshipType === 'Mixed'
                              ? 'Multiple Contributions'
                              : sponsor.sponsorshipType}
                    </p>
                  )}

                  {sponsor.description && (
                    <p className="mb-5 leading-relaxed text-gray-600">
                      {sponsor.description}
                    </p>
                  )}

                  {sponsor.website && (
                    <a
                      href={getWebsiteUrl(sponsor.website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-blue-800 hover:text-blue-950 hover:underline"
                    >
                      Visit Website →
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WAYS TO SUPPORT */}
      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-900">
              Ways You Can Support
            </h2>

            <p className="text-gray-600">
              Every contribution can make a meaningful difference.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: '📖',
                title: 'Learning Resources',
                description: 'Books, stationery and classroom materials.'
              },
              {
                icon: '💻',
                title: 'Technology',
                description: 'Computers, internet access and digital equipment.'
              },
              {
                icon: '⚽',
                title: 'Sports and Activities',
                description: 'Sports equipment and extracurricular programmes.'
              },
              {
                icon: '🏗️',
                title: 'School Development',
                description: 'Infrastructure, facilities and school improvements.'
              }
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-white p-7 shadow-sm"
              >
                <div className="mb-4 text-4xl">{item.icon}</div>
                <h3 className="mb-3 font-bold text-gray-900">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARTNERSHIP ENQUIRY FORM */}
      <section id="partnership-enquiry" className="px-6 py-20">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">

          <div>
            <p className="mb-3 font-semibold uppercase tracking-wider text-blue-800">
              Let's Work Together
            </p>

            <h2 className="mb-6 text-3xl font-bold text-gray-900 md:text-4xl">
              Start a Partnership With Us
            </h2>

            <p className="mb-6 leading-relaxed text-gray-600">
              Are you interested in supporting Masibambane College?
              Complete the enquiry form and tell us how you would like
              to contribute.
            </p>

            <p className="mb-8 leading-relaxed text-gray-600">
              Our school team will review your enquiry and contact you
              to discuss possible partnership opportunities.
            </p>

            <div className="rounded-xl bg-blue-950 p-8 text-white">
              <h3 className="mb-3 text-xl font-bold">
                Your Contribution Matters
              </h3>

              <p className="leading-relaxed text-blue-100">
                Whether you are a business, organisation or individual,
                we welcome your interest in helping our school and learners.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg md:p-8">
            <h3 className="mb-2 text-2xl font-bold text-gray-900">
              Partnership Enquiry
            </h3>

            <p className="mb-8 text-sm text-gray-500">
              Fields marked with * are required.
            </p>

            {success && (
              <div
                role="status"
                className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800"
              >
                {success}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Organisation / Company Name *
                </label>

                <input
                  type="text"
                  name="organizationName"
                  value={formData.organizationName}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="Enter organisation name"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Contact Person *
                </label>

                <input
                  type="text"
                  name="contactPerson"
                  value={formData.contactPerson}
                  onChange={handleChange}
                  required
                  maxLength={120}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Email Address *
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    maxLength={150}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Telephone Number
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    maxLength={30}
                    placeholder="Enter phone number"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Type of Sponsorship *
                </label>

                <select
                  name="sponsorshipType"
                  value={formData.sponsorshipType}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Select sponsorship type</option>
                  <option value="Monetary">Financial Contribution</option>
                  <option value="Goods">Goods and Resources</option>
                  <option value="Services">Professional Services</option>
                  <option value="Mixed">Multiple Contributions</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  How Would You Like to Contribute? *
                </label>

                <textarea
                  name="contributionDescription"
                  value={formData.contributionDescription}
                  onChange={handleChange}
                  required
                  maxLength={2000}
                  rows={4}
                  placeholder="Tell us what you would like to contribute..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Additional Message
                </label>

                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  maxLength={3000}
                  rows={3}
                  placeholder="Any additional information..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-950 px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Submitting Enquiry...' : 'Submit Partnership Enquiry'}
              </button>

              <p className="text-center text-xs leading-relaxed text-gray-500">
                Submitting this form does not constitute a payment or
                automatically confirm a sponsorship. Our team will
                contact you after reviewing your enquiry.
              </p>
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}

export default PartnerWithUs
