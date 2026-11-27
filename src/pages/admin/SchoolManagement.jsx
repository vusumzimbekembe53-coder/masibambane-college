
import { useNavigate, Link } from 'react-router-dom'

function SchoolManagement() {
  const navigate = useNavigate()

  const managementItems = [
    {
      title: 'Learner Management',
      description: 'Register newly admitted learners, manage learner records and allocate classes.',
      icon: '🎓',
      path: '/admin/school-management/learners',
      status: 'Available',
      available: true
    },
    {
      title: 'Programme of Assessment',
      description: 'Set up assessment tasks, terms, maximum marks and assessment weighting.',
      icon: '📝',
      path: '/admin/school-management/assessments',
      status: 'Available',
      available: true
    },
    {
  title: 'Marks Capture',
  description: 'Capture learner marks by grade, class, subject and assessment.',
  icon: '📊',
  path: '/admin/school-management/assessments',
  status: 'Available',
  available: true
},
    {
      title: 'Teacher Absence Reports',
      description: 'View teacher absence reports, review reasons and supporting documents, and manage report statuses.',
      icon: '📋',
      path: '/admin/school-management/absence-reports',
      status: 'Available',
      available: true
    }
  ]

  return (
    <div className="min-h-screen bg-slate-100">

      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between sm:items-center gap-4">

          <div>
            <h1 className="text-xl font-bold">
              Masibambane College
            </h1>
            <p className="text-sm text-gray-300">
              School Management
            </p>
          </div>

          <Link
            to="/admin/dashboard"
            className="text-sm hover:text-[#C5A253] transition"
          >
            ← Back to Dashboard
          </Link>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        <div className="mb-8">
          <p className="text-gray-500 text-sm">
            Administration / School Management
          </p>

          <h2 className="text-3xl font-bold text-[#1B2A4A] mt-2">
            School Management
          </h2>

          <p className="text-gray-600 mt-2">
            Manage learner records, academic assessments and teacher administration.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {managementItems.map((item) => (
            <button
              key={item.title}
              type="button"
              disabled={!item.available}
              onClick={() => navigate(item.path)}
              className={`text-left bg-white p-6 rounded-xl shadow-sm border border-gray-100 transition ${
                item.available
                  ? 'hover:shadow-md hover:-translate-y-1 cursor-pointer'
                  : 'cursor-not-allowed opacity-70'
              }`}
            >

              <div className="flex justify-between items-start gap-3">
                <span className="text-3xl">
                  {item.icon}
                </span>

                <span className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-700">
                  {item.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-[#1B2A4A] mt-4">
                {item.title}
              </h3>

              <p className="text-gray-500 text-sm mt-2">
                {item.description}
              </p>

              <p className="text-xs mt-4 font-semibold text-[#1B2A4A]">
                {item.available ? 'Open section →' : 'Coming soon'}
              </p>

            </button>
          ))}

        </div>

      </main>
    </div>
  )
}

export default SchoolManagement
