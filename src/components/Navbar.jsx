
import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import logo from '../assets/logo.png'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [staff, setStaff] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    const checkStaffSession = async () => {
      try {
        const response = await fetch(`${API_URL}/api/staff/me`, {
          credentials: 'include'
        })

        if (!response.ok) {
          setStaff(null)
          return
        }

        const data = await response.json()
        setStaff(data.staff || data.user || null)
      } catch (error) {
        console.error('Could not verify staff session:', error)
        setStaff(null)
      } finally {
        setCheckingSession(false)
      }
    }

    checkStaffSession()
  }, [])

  const role = staff?.role?.toLowerCase()

  const isAdmin = [
    'super_admin',
    'principal',
    'admin'
  ].includes(role)

  const dashboardLink = isAdmin
    ? '/admin/dashboard'
    : '/teacher/dashboard'

  const dashboardName = isAdmin
    ? 'Admin Dashboard'
    : 'My Dashboard'

  const links = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Contact', path: '/contact' }
  ]

  // Public visitors can see Partner With Us and Staff Login.
  // Logged-in staff can see their dashboard instead.
  if (!checkingSession) {
    if (staff) {
      links.push({
        name: dashboardName,
        path: dashboardLink
      })
    } else {
      links.push({
        name: 'Partner With Us',
        path: '/partner-with-us'
      })

      links.push({
        name: 'Staff Login',
        path: '/staff/login'
      })
    }
  }

  const linkClass = ({ isActive }) =>
    `block font-medium transition-colors duration-200 ${
      isActive
        ? 'text-[#D4A017]'
        : 'text-[#1B2A4A] hover:text-[#D4A017]'
    }`

  const closeMenu = () => setMenuOpen(false)

  return (
    <nav className="w-full bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">

        {/* School Logo */}
        <NavLink
          to="/"
          onClick={closeMenu}
          className="flex items-center"
        >
          <img
            src={logo}
            alt="Masibambane College"
            className="h-20 sm:h-24 md:h-26 w-auto object-contain"
          />
        </NavLink>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-5 lg:gap-7">
          {links.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === '/'}
              className={linkClass}
            >
              {item.name}
            </NavLink>
          ))}
        </div>

        {/* Desktop Apply Button - Visitors Only */}
        {!staff && !checkingSession && (
          <NavLink
            to="/apply"
            className="hidden md:inline-block bg-[#1B2A4A] text-white px-5 lg:px-6 py-3 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300"
          >
            Apply Now
          </NavLink>
        )}

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden p-2 text-[#1B2A4A] hover:text-[#D4A017]"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white shadow-md">
          <div className="flex flex-col px-6 py-4 gap-5">

            {links.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === '/'}
                onClick={closeMenu}
                className={linkClass}
              >
                {item.name}
              </NavLink>
            ))}

            {/* Mobile Apply Button - Visitors Only */}
            {!staff && !checkingSession && (
              <NavLink
                to="/apply"
                onClick={closeMenu}
                className="w-full text-center bg-[#1B2A4A] text-white px-6 py-3 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300"
              >
                Apply Now
              </NavLink>
            )}

          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar
