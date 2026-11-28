
import { useEffect, useState } from 'react'
import heroImage from '../../assets/hero.jpg'
import image1 from '../../assets/1.jpg'
import image2 from '../../assets/2.jpg'
import { Link } from 'react-router-dom'

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '')

function Home() {
  const [announcements, setAnnouncements] = useState([])
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true)

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/announcements/public`
        )

        if (!response.ok) {
          throw new Error('Could not load announcements')
        }

        const data = await response.json()

        const announcementList = Array.isArray(data)
          ? data
          : data.announcements || []

        setAnnouncements(
          announcementList
            .sort(
              (a, b) =>
                new Date(b.publishDate) - new Date(a.publishDate)
            )
            .slice(0, 4)
        )
      } catch (error) {
        console.error('Announcement loading error:', error)
      } finally {
        setLoadingAnnouncements(false)
      }
    }

    fetchAnnouncements()
  }, [])

  const formatDate = (date) => {
    if (!date) return ''

    return new Date(date).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  const getCategoryStyle = (category) => {
    switch (category) {
      case 'Urgent':
        return 'bg-red-100 text-red-700 border-red-200'
      case 'Academic':
        return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'Events':
        return 'bg-purple-100 text-purple-700 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#333333]">

      {/* Hero Section */}
      <section className="relative min-h-[620px] md:min-h-[700px] flex items-center overflow-hidden bg-[#1B2A4A]">

        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url("${heroImage}")`
          }}
        />

        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#101C32]/95 via-[#1B2A4A]/85 to-[#1B2A4A]/50" />

        {/* Decorative Gold Detail */}
        <div className="absolute top-0 right-0 w-1/3 h-full bg-[#D4A017]/10 -skew-x-12 translate-x-1/2" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 py-24">

          <div className="max-w-4xl">

            {/* Welcome Label */}
            <div className="flex items-center gap-3 mb-8">
              <span className="w-12 h-[2px] bg-[#D4A017]" />

              <p className="text-[#D4A017] font-bold uppercase tracking-[4px] text-xs md:text-sm">
                Welcome to Masibambane College
              </p>
            </div>

            {/* School Motto */}
            <p className="text-white/80 uppercase tracking-[5px] text-sm md:text-base font-semibold mb-5">
              Our Motto
            </p>

            <h1 className="text-5xl sm:text-6xl md:text-8xl font-extrabold leading-[1.05] tracking-tight mb-8">
              <span className="block text-white">
                CARE AND
              </span>

              <span className="block text-[#D4A017] mt-2">
                EXCELLENCE
              </span>
            </h1>

            <div className="w-24 h-1.5 bg-[#D4A017] rounded-full mb-8" />

            {/* Description */}
            <p className="text-gray-200 text-lg md:text-xl leading-relaxed mb-10 max-w-2xl">
              At Masibambane College, we believe in nurturing every
              learner through quality education, care and a commitment
              to excellence. Together, we build brighter futures.
            </p>

            {/* School Information */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-10 text-white/90 text-sm md:text-base">

              <span className="flex items-center gap-2">
                <span className="text-[#D4A017]">◆</span>
                Grade R–12
              </span>

              <span className="hidden sm:block text-white/40">|</span>

              <span className="flex items-center gap-2">
                <span className="text-[#D4A017]">◆</span>
                Orange Farm
              </span>

              <span className="hidden sm:block text-white/40">|</span>

              <span className="flex items-center gap-2">
                <span className="text-[#D4A017]">◆</span>
                Independent School
              </span>

            </div>

            {/* Buttons */}
            <div className="flex flex-wrap gap-4">

              <Link
                to="/apply"
                className="bg-[#D4A017] text-[#1B2A4A] px-9 py-4 rounded-md font-bold hover:bg-white transition duration-300 shadow-lg text-center"
              >
                Apply Now
                <span className="ml-3">→</span>
              </Link>

              <Link
                to="/about"
                className="border-2 border-white/80 text-white px-9 py-4 rounded-md font-bold hover:bg-white hover:text-[#1B2A4A] transition duration-300 text-center"
              >
                Discover Our School
              </Link>

            </div>

          </div>

          {/* Bottom Motto Strip */}
          <div className="mt-16 pt-6 border-t border-white/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

            <p className="text-white/70 text-xs md:text-sm uppercase tracking-[3px]">
              Masibambane College
            </p>

            <p className="text-[#D4A017] text-sm font-bold uppercase tracking-[3px]">
              CARE AND EXCELLENCE
            </p>

          </div>

        </div>
      </section>

      {/* School Highlights */}
      <section className="py-20 bg-[#F5F5F5]">
        <div className="max-w-7xl mx-auto px-6">

          <div className="text-center mb-14">
            <p className="text-[#D4A017] font-semibold uppercase tracking-widest">
              Masibambane College
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mt-3">
              Growing Together, Achieving Excellence
            </h2>

            <p className="text-gray-600 mt-4 max-w-2xl mx-auto">
              A learning environment dedicated to developing confident,
              capable and future-ready learners.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                number: 'Grade R–12',
                title: 'Complete Schooling',
                description:
                  'A learning journey from foundation phase through to matric.'
              },
              {
                number: 'Since 1996',
                title: 'A Proud History',
                description:
                  'Building educational opportunities in the Orange Farm community.'
              },
              {
                number: '95.7%',
                title: '2023 Matric Pass Rate',
                description:
                  'Celebrating the achievements and academic success of our learners.'
              }
            ].map((item, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-xl shadow-sm text-center border-b-4 border-[#D4A017] hover:shadow-lg hover:-translate-y-1 transition duration-300"
              >
                <h3 className="text-3xl font-bold text-[#1B2A4A] mb-3">
                  {item.number}
                </h3>

                <h4 className="text-lg font-semibold mb-3">
                  {item.title}
                </h4>

                <p className="text-gray-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Matric Results Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">

          <div className="text-center mb-14">
            <p className="text-[#D4A017] font-semibold uppercase tracking-widest">
              Academic Achievement
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mt-3">
              A Tradition of Academic Excellence
            </h2>

            <p className="text-gray-600 mt-4 max-w-2xl mx-auto">
              Celebrating the dedication, hard work and achievements
              of our matric learners over the past three years.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">

            {/* 2025 */}
            <div className="bg-[#F5F5F5] rounded-xl p-8 border-t-4 border-[#D4A017] hover:shadow-lg transition">
              <p className="text-gray-500 font-semibold uppercase tracking-wider">
                Matric Results
              </p>

              <h3 className="text-2xl font-bold text-[#1B2A4A] mt-2">
                Class of 2025
              </h3>

              <p className="text-5xl font-bold text-[#D4A017] my-6">
                89.8%
              </p>

              <p className="text-gray-600">
                Overall matric pass rate
              </p>

              <div className="border-t border-gray-200 mt-6 pt-5">
                <p className="text-[#1B2A4A] font-semibold">
                  79 out of 88 learners passed
                </p>
              </div>
            </div>

            {/* 2024 */}
            <div className="bg-[#F5F5F5] rounded-xl p-8 border-t-4 border-[#D4A017] hover:shadow-lg transition">
              <p className="text-gray-500 font-semibold uppercase tracking-wider">
                Matric Results
              </p>

              <h3 className="text-2xl font-bold text-[#1B2A4A] mt-2">
                Class of 2024
              </h3>

              <p className="text-5xl font-bold text-[#D4A017] my-6">
                98.1%
              </p>

              <p className="text-gray-600">
                Overall matric pass rate
              </p>

              <div className="border-t border-gray-200 mt-6 pt-5 space-y-2">
                <p className="text-[#1B2A4A] font-semibold">
                  76% Bachelor passes
                </p>
                <p className="text-gray-600">
                  15% Higher Certificate passes
                </p>
                <p className="text-gray-600">
                  59 distinctions achieved
                </p>
              </div>
            </div>

            {/* 2023 */}
            <div className="bg-[#F5F5F5] rounded-xl p-8 border-t-4 border-[#D4A017] hover:shadow-lg transition">
              <p className="text-gray-500 font-semibold uppercase tracking-wider">
                Matric Results
              </p>

              <h3 className="text-2xl font-bold text-[#1B2A4A] mt-2">
                Class of 2023
              </h3>

              <p className="text-5xl font-bold text-[#D4A017] my-6">
                95.7%
              </p>

              <p className="text-gray-600">
                Overall matric pass rate
              </p>

              <div className="border-t border-gray-200 mt-6 pt-5 space-y-2">
                <p className="text-[#1B2A4A] font-semibold">
                  59% Bachelor passes
                </p>
                <p className="text-gray-600">
                  33% Diploma passes
                </p>
                <p className="text-gray-600">
                  7% Higher Certificate passes
                </p>
              </div>
            </div>

          </div>

          <p className="text-xs text-gray-500 text-center mt-8">
            Results compiled from Education Africa annual reports and
            published matric performance data.
          </p>

        </div>
      </section>

      {/* Principal's Welcome Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-14 items-center">

          <div className="flex justify-center">
            <div className="w-full max-w-md h-[420px] bg-[#F5F5F5] rounded-2xl border border-gray-200 flex flex-col items-center justify-center shadow-sm">

              <div className="w-32 h-32 rounded-full bg-[#1B2A4A] flex items-center justify-center mb-5">
                <span className="text-4xl font-bold text-[#D4A017]">DJ</span>
              </div>

              <p className="text-[#1B2A4A] font-semibold text-lg">
                Principal's Photo
              </p>

              <p className="text-gray-500 text-sm mt-2">
                Image placeholder
              </p>

            </div>
          </div>

          <div>
            <p className="text-[#D4A017] uppercase tracking-widest font-semibold mb-3">
              A Message from Our Principal
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-6">
              Welcome to Masibambane College
            </h2>

            <p className="text-gray-600 leading-relaxed mb-5">
              At Masibambane College, we believe that education is the foundation
              for opportunity, growth and a brighter future.
            </p>

            <p className="text-gray-600 leading-relaxed mb-5">
              Our commitment is to create an environment where every learner is
              encouraged to discover their potential, develop confidence and
              strive for excellence.
            </p>

            <p className="text-gray-600 leading-relaxed mb-8">
              Together, we continue building a community where learning,
              responsibility and achievement go hand in hand.
            </p>

            <div className="border-l-4 border-[#D4A017] pl-5">
              <h3 className="text-[#1B2A4A] font-bold text-xl">
                Mr David Jennings
              </h3>
              <p className="text-gray-500 text-sm">
                Principal – Masibambane College
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* About Preview Section */}
      <section className="py-20 bg-[#1B2A4A] text-white">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">

          <div>
            <p className="text-[#D4A017] font-semibold uppercase tracking-widest mb-3">
              Who We Are
            </p>

            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Education, Opportunity and Excellence
            </h2>

            <p className="text-gray-300 leading-relaxed mb-5">
              Masibambane College is an independent school in Orange Farm,
              providing education from Grade R to Grade 12.
            </p>

            <p className="text-gray-300 leading-relaxed mb-8">
              Since its establishment, the school has been committed to
              creating opportunities for learners through education,
              personal development and academic growth.
            </p>

            <Link
              to="/about"
              className="inline-block bg-[#D4A017] text-[#1B2A4A] px-8 py-3 rounded-md font-semibold hover:bg-white transition duration-300"
            >
              Learn More About Us
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <img
              src={image1}
              alt="Masibambane College"
              className="w-full h-64 object-cover rounded-xl shadow-lg"
            />

            <img
              src={image2}
              alt="Masibambane College"
              className="w-full h-72 object-cover rounded-xl shadow-lg mt-10"
            />
          </div>

        </div>
      </section>

      {/* Announcements Section */}
      {!loadingAnnouncements && announcements.length > 0 && (
        <section className="relative py-20 bg-gradient-to-b from-[#F8FAFC] to-[#EEF2F7]">
          <div className="max-w-7xl mx-auto px-6">

            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="inline-block text-[#B88913] bg-[#D4A017]/10 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-[0.2em] mb-4">
                Stay Updated
              </span>

              <h2 className="text-3xl md:text-5xl font-extrabold text-[#1B2A4A]">
                School Announcements
              </h2>

              <div className="w-20 h-1 bg-[#D4A017] mx-auto mt-5 rounded-full" />

              <p className="text-gray-600 mt-5 leading-relaxed text-base md:text-lg">
                Keep up with the latest news, important notices and activities
                at Masibambane College.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-7">
              {announcements.map((announcement) => (
                <article
                  key={announcement._id}
                  className={`group relative bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100 ${
                    announcement.category === 'Urgent'
                      ? 'ring-1 ring-red-200'
                      : ''
                  }`}
                >
                  <div
                    className={`h-1.5 w-full ${
                      announcement.category === 'Urgent'
                        ? 'bg-red-600'
                        : 'bg-[#D4A017]'
                    }`}
                  />

                  <div className="p-6 md:p-8">

                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                      <span
                        className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${getCategoryStyle(
                          announcement.category
                        )}`}
                      >
                        {announcement.category || 'General'}
                      </span>

                      <span className="flex items-center gap-2 text-sm text-gray-500">
                        <svg
                          className="w-4 h-4 text-[#D4A017]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        {formatDate(announcement.publishDate)}
                      </span>
                    </div>

                    {announcement.category === 'Urgent' && (
                      <div className="flex items-center gap-2 text-red-600 text-xs font-bold uppercase tracking-widest mb-3">
                        <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
                        Important Notice
                      </div>
                    )}

                    <h3 className="text-xl md:text-2xl font-bold text-[#1B2A4A] mb-4 leading-snug group-hover:text-[#B88913] transition-colors">
                      {announcement.title}
                    </h3>

                    <p className="text-gray-600 leading-7 whitespace-pre-line break-words text-[15px]">
                      {announcement.content}
                    </p>

                    <div className="mt-7 pt-5 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                        Masibambane College
                      </span>

                      <span className="w-8 h-8 rounded-full bg-[#D4A017]/10 flex items-center justify-center text-[#B88913] group-hover:bg-[#D4A017] group-hover:text-white transition-all">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </span>
                    </div>

                  </div>
                </article>
              ))}
            </div>

            <div className="text-center mt-12">
              <p className="text-gray-500 text-sm">
                For further information, please contact the school office.
              </p>
            </div>

          </div>
        </section>
      )}

      {/* Admissions CTA */}
      <section className="bg-[#D4A017] py-16 px-6">
        <div className="max-w-5xl mx-auto text-center">

          <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-4">
            Give Your Child a Brighter Future
          </h2>

          <p className="text-[#1B2A4A] text-lg mb-8">
            Join the Masibambane College community. Take the first step towards
            quality education from Grade R to Grade 12.
          </p>

          <Link
            to="/apply"
            className="inline-block bg-[#1B2A4A] text-white px-8 py-3 rounded-md font-semibold hover:bg-white hover:text-[#1B2A4A] transition duration-300"
          >
            Start Your Application
          </Link>

        </div>
      </section>

    </div>
  )
}

export default Home
