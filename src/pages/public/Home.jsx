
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
      <section className="bg-[#1B2A4A] text-white">
        <div className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">

          <div>
            <p className="text-[#D4A017] font-semibold uppercase tracking-[3px] mb-4">
              Welcome to Masibambane College
            </p>

            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
              Inspiring Excellence.
              <span className="text-[#D4A017]"> Building Futures.</span>
            </h1>

            <p className="text-gray-300 text-lg leading-relaxed mb-8 max-w-xl">
              Providing quality education from Grade R to Grade 12,
              empowering learners to reach their full potential.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/apply"
                className="bg-[#D4A017] text-[#1B2A4A] px-8 py-3 rounded-md font-semibold hover:bg-white transition duration-300"
              >
                Apply Now
              </Link>

              <Link
                to="/about"
                className="border border-white px-8 py-3 rounded-md font-semibold hover:bg-white hover:text-[#1B2A4A] transition duration-300"
              >
                Discover Our School
              </Link>
            </div>
          </div>

          <div className="relative h-[350px] md:h-[580px] rounded-2xl overflow-hidden shadow-2xl">
            <img
              src={heroImage}
              alt="Masibambane College"
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#1B2A4A]/70 via-transparent to-transparent" />

            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-sm uppercase tracking-widest text-[#D4A017] font-semibold">
                Masibambane College
              </p>

              <h2 className="text-2xl md:text-3xl font-bold mt-2">
                Building Brighter Futures
              </h2>

              <p className="text-gray-200 mt-2">
                Orange Farm · Grade R–12
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* Announcements Section */}
      {!loadingAnnouncements && announcements.length > 0 && (
        <section className="py-16 bg-[#F5F5F5]">
          <div className="max-w-7xl mx-auto px-6">

            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
              <div>
                <p className="text-[#D4A017] font-semibold uppercase tracking-widest">
                  Stay Updated
                </p>

                <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mt-3">
                  School Announcements
                </h2>

                <p className="text-gray-600 mt-3 max-w-2xl">
                  Keep up with the latest news, important notices and
                  activities at Masibambane College.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {announcements.map((announcement) => (
                <article
                  key={announcement._id}
                  className={`bg-white rounded-xl p-6 md:p-8 shadow-sm hover:shadow-lg transition duration-300 border ${
                    announcement.category === 'Urgent'
                      ? 'border-l-4 border-l-red-600 border-gray-200'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${getCategoryStyle(
                        announcement.category
                      )}`}
                    >
                      {announcement.category || 'General'}
                    </span>

                    <span className="text-sm text-gray-500">
                      {formatDate(announcement.publishDate)}
                    </span>

                  </div>

                  {announcement.category === 'Urgent' && (
                    <p className="text-red-600 text-xs font-bold uppercase tracking-wider mb-2">
                      Important Notice
                    </p>
                  )}

                  <h3 className="text-xl md:text-2xl font-bold text-[#1B2A4A] mb-4">
                    {announcement.title}
                  </h3>

                  <p className="text-gray-600 leading-relaxed whitespace-pre-line break-words">
                    {announcement.content}
                  </p>

                </article>
              ))}
            </div>

            <p className="text-center text-sm text-gray-500 mt-8">
              For further information, please contact the school office.
            </p>

          </div>
        </section>
      )}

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

      {/* 2027 Grade R Admissions Notice */}
      <section className="py-14 px-6 bg-[#F5F5F5]">
        <div className="max-w-5xl mx-auto bg-white border-l-4 border-[#D4A017] shadow-md rounded-lg p-8 md:p-10">

          <p className="text-[#D4A017] font-bold uppercase tracking-wider mb-3">
            2027 Admissions
          </p>

          <h2 className="text-2xl md:text-3xl font-bold text-[#1B2A4A] mb-4">
            Grade R Spaces Still Available for 2027!
          </h2>

          <p className="text-gray-600 leading-relaxed mb-6">
            Parents and guardians interested in Grade R admission for 2027
            are invited to visit the school office for further information.
          </p>

          <h3 className="font-bold text-[#1B2A4A] mb-3">
            School Office Hours
          </h3>

          <div className="space-y-2 text-gray-700">
            <p>
              <strong>Monday – Thursday:</strong> 08:00 – 15:00
            </p>
            <p>
              <strong>Friday:</strong> 08:00 – 13:00
            </p>
          </div>

          <p className="text-sm text-gray-500 mt-6">
            Please visit the Masibambane College office for further details.
          </p>

        </div>
      </section>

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
