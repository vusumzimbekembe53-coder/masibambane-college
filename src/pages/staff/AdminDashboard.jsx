
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function AdminDashboard() {
  const navigate = useNavigate()

  const [staff, setStaff] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkStaff = async () => {
      try {
        const response = await fetch(`${API_URL}/api/staff/me`, {
          credentials: 'include'
        })

        if (!response.ok) {
          navigate('/staff/login')
          return
        }

        const data = await response.json()

        if (!['super_admin', 'principal', 'admin'].includes(data.staff.role)) {
          navigate('/teacher/dashboard')
          return
        }

        setStaff(data.staff)
      } catch (error) {
        console.error('Staff authentication error:', error)
        navigate('/staff/login')
      } finally {
        setLoading(false)
      }
    }

    checkStaff()
  }, [navigate])

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/staff/logout`, {
        method: 'POST',
        credentials: 'include'
      })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      navigate('/')
    }
  }

  const dashboardItems = [
    {
      title: 'Admissions',
      description: 'Review applications, learner documents and admission decisions.',
      icon: '📋',
      path: '/admin/admissions',
      status: 'Available'
    },
    {
      title: 'Staff Management',
      description: 'Manage teachers and administrative staff accounts.',
      icon: '👥',
      path: '/admin/staff',
      status: 'Available'
    },
    {
      title: 'Sponsors & Donations',
      description: 'Register sponsors, record donations and monitor contributions.',
      icon: '🤝',
      path: '/admin/sponsors',
      status: 'Available'
    },
    {
      title: 'Announcements',
      description: 'Create, edit and publish important school announcements.',
      icon: '📢',
      path: '/admin/announcements',
      status: 'Available'
    },
    {
      title: 'School Documents',
      description: 'Upload, update and share school timetables, policies and learning resources with teachers.',
      icon: '📁',
      path: '/admin/school-documents',
      status: 'Available'
    },
    {
      title: 'Gallery Management',
      description: 'Upload school photographs, add captions and remove unwanted images from the public Gallery.',
      icon: '🖼️',
      path: '/admin/gallery',
      status: 'New'
    },
    {
      title: 'Reports',
      description: 'View admissions statistics and other school reports.',
      icon: '📊',
      path: '/admin/admissions/reports',
      status: 'Available'
    },
    {
      title: 'School Management',
      description: 'Manage learners, classes, teacher assignments and academic administration.',
      icon: '🏫',
      path: '/admin/school-management',
      status: 'Available'
    }
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-gray-600">Loading dashboard...</p>
      </div>
    )
  }

  if (!staff) return null

  return (
    <div className="min-h-screen bg-slate-100">

      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

          <div>
            <h1 className="text-xl font-bold">
              Masibambane College
            </h1>

            <p className="text-sm text-gray-300">
              Administration Portal
            </p>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-sm text-white hover:text-[#C5A253] transition"
            >
              ← Back to Home
            </Link>

            <button
              onClick={handleLogout}
              className="bg-white text-[#1B2A4A] px-4 py-2 rounded-lg font-semibold hover:bg-gray-200 transition"
            >
              Logout
            </button>
          </div>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        <div className="mb-8">
          <p className="text-gray-500 text-sm">
            Administration / Dashboard
          </p>

          <h2 className="text-3xl font-bold text-[#1B2A4A] mt-2">
            Welcome, {staff.firstName}
          </h2>

          <p className="text-gray-600 mt-2">
            Manage the school's administration from one place.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {dashboardItems.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => navigate(item.path)}
              className="text-left bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-1 transition"
            >

              <div className="flex justify-between items-start">
                <div className="text-3xl mb-4">
                  {item.icon}
                </div>

                <span className={`text-xs px-3 py-1 rounded-full ${
                  item.status === 'Available'
                    ? 'bg-green-100 text-green-700'
                    : item.status === 'New'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {item.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-[#1B2A4A]">
                {item.title}
              </h3>

              <p className="text-gray-500 text-sm mt-2">
                {item.description}
              </p>

              <p className="text-xs mt-4 font-semibold text-[#1B2A4A]">
                Open section →
              </p>

            </button>
          ))}

        </div>

        <div className="mt-10 bg-white p-6 rounded-xl shadow-sm">
          <h3 className="font-bold text-[#1B2A4A]">
            Account Information
          </h3>

          <div className="mt-4 space-y-2 text-sm text-gray-600">
            <p>Name: {staff.firstName} {staff.lastName}</p>
            <p>Email: {staff.email}</p>
            <p>Role: {staff.role.replace('_', ' ')}</p>
          </div>
        </div>

      </main>
    </div>
  )
}

export default AdminDashboard
