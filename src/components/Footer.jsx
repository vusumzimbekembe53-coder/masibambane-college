
import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin } from 'lucide-react'

function Footer() {
  return (
    <footer className="bg-[#1B2A4A] text-white">
      <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

        {/* School Information */}
        <div>
          <h2 className="text-2xl font-bold text-[#D4A017] mb-4">
            Masibambane College
          </h2>

          <p className="text-gray-300 leading-relaxed">
            Inspiring excellence and building futures through quality
            education from Grade R to Grade 12.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Quick Links</h3>

          <div className="flex flex-col gap-3 text-gray-300">
            <Link to="/" className="hover:text-[#D4A017] transition">
              Home
            </Link>

            <Link to="/about" className="hover:text-[#D4A017] transition">
              About
            </Link>

            <Link to="/gallery" className="hover:text-[#D4A017] transition">
              Gallery
            </Link>

            <Link to="/contact" className="hover:text-[#D4A017] transition">
              Contact
            </Link>

            <Link to="/apply" className="hover:text-[#D4A017] transition">
              Apply Now
            </Link>

            <Link
              to="/staff/login"
              className="hover:text-[#D4A017] transition"
            >
              Staff Login
            </Link>
          </div>
        </div>

        {/* Contact Information */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Contact Us</h3>

          <div className="flex flex-col gap-4 text-gray-300">

            <p className="flex items-start gap-3">
              <MapPin size={20} className="text-[#D4A017] shrink-0 mt-1" />
              <span>15750 Ext 2, Orange Farm</span>
            </p>

            <p className="flex items-center gap-3">
              <Phone size={20} className="text-[#D4A017] shrink-0" />
              <a href="tel:0118501012" className="hover:text-[#D4A017]">
                011 850 1012
              </a>
            </p>

            <p className="flex items-start gap-3 break-all">
              <Mail size={20} className="text-[#D4A017] shrink-0 mt-1" />
              <a
                href="mailto:masibambanehead@vodamail.co.za"
                className="hover:text-[#D4A017]"
              >
                masibambanehead@vodamail.co.za
              </a>
            </p>

          </div>
        </div>

        {/* Social Media */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Connect With Us</h3>

          <a
            href="https://www.facebook.com/masibambanecollegepage/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center text-gray-300 hover:text-[#D4A017] hover:underline transition"
          >
            Visit Our Facebook Page →
          </a>

          <p className="text-gray-400 text-sm mt-4">
            Follow our page for school updates, announcements and important
            information.
          </p>
        </div>

      </div>

      {/* Copyright */}
      <div className="border-t border-white/20">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row justify-between items-center gap-3 text-sm text-gray-300">

          <p>
            © {new Date().getFullYear()} Masibambane College. All rights reserved.
          </p>

          <p>Orange Farm, Gauteng, South Africa</p>

        </div>
      </div>
    </footer>
  )
}

export default Footer
