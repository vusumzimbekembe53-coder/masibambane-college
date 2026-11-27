
import { useState } from 'react'
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react'

function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const subject = encodeURIComponent(formData.subject || 'Website enquiry')
    const body = encodeURIComponent(
      `Name: ${formData.name}\nEmail: ${formData.email}\nPhone: ${formData.phone}\n\nMessage:\n${formData.message}`
    )

    window.location.href = `mailto:masibambanehead@vodamail.co.za?subject=${subject}&body=${body}`
  }

  return (
    <div className="bg-white min-h-screen">

      {/* Hero */}
      <section className="bg-[#1B2A4A] text-white py-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-[#D4A017] uppercase tracking-[3px] font-semibold mb-4">
            We Would Love to Hear From You
          </p>

          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Contact Us
          </h1>

          <p className="text-gray-300 text-lg max-w-2xl mx-auto">
            Get in touch with Masibambane College for enquiries,
            admissions information and general assistance.
          </p>
        </div>
      </section>

      {/* Contact Information and Form */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12">

          {/* Contact Details */}
          <div className="lg:col-span-1">
            <p className="text-[#D4A017] uppercase tracking-widest font-semibold mb-3">
              Get In Touch
            </p>

            <h2 className="text-3xl font-bold text-[#1B2A4A] mb-6">
              Contact Information
            </h2>

            <p className="text-gray-600 leading-relaxed mb-10">
              Our team is available to assist parents, learners
              and prospective families.
            </p>

            <div className="space-y-8">

              <div className="flex gap-4">
                <div className="bg-[#F5F5F5] p-4 rounded-lg h-fit">
                  <MapPin className="text-[#D4A017]" size={24} />
                </div>

                <div>
                  <h3 className="font-bold text-[#1B2A4A] mb-1">Our Address</h3>
                  <p className="text-gray-600">
                    15750 Ext 2,<br />
                    Orange Farm,<br />
                    Gauteng, South Africa
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="bg-[#F5F5F5] p-4 rounded-lg h-fit">
                  <Phone className="text-[#D4A017]" size={24} />
                </div>

                <div>
                  <h3 className="font-bold text-[#1B2A4A] mb-1">Phone</h3>
                  <a
                    href="tel:0118501012"
                    className="text-gray-600 hover:text-[#D4A017]"
                  >
                    011 850 1012
                  </a>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="bg-[#F5F5F5] p-4 rounded-lg h-fit">
                  <Mail className="text-[#D4A017]" size={24} />
                </div>

                <div>
                  <h3 className="font-bold text-[#1B2A4A] mb-1">Email</h3>
                  <a
                    href="mailto:masibambanehead@vodamail.co.za"
                    className="text-gray-600 hover:text-[#D4A017] break-all"
                  >
                    masibambanehead@vodamail.co.za
                  </a>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="bg-[#F5F5F5] p-4 rounded-lg h-fit">
                  <Clock className="text-[#D4A017]" size={24} />
                </div>

                <div>
                  <h3 className="font-bold text-[#1B2A4A] mb-1">Office Hours</h3>
                  <p className="text-gray-600">
                    Monday – Thursday: 08:00 – 15:00<br />
                    Friday: 08:00 – 13:00
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2 bg-[#F5F5F5] p-8 md:p-10 rounded-xl">

            <h2 className="text-2xl font-bold text-[#1B2A4A] mb-2">
              Send Us a Message
            </h2>

            <p className="text-gray-600 mb-8">
              Complete the form below and we will get back to you.
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                <div>
                  <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                    Full Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter your full name"
                    className="w-full p-4 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                    Email Address
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="Enter your email"
                    className="w-full p-4 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  />
                </div>

              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                <div>
                  <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                    Phone Number
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter your phone number"
                    className="w-full p-4 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                    Subject
                  </label>

                  <select
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    className="w-full p-4 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                  >
                    <option value="">Select a subject</option>
                    <option value="Admissions Enquiry">Admissions Enquiry</option>
                    <option value="General Enquiry">General Enquiry</option>
                    <option value="School Information">School Information</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Your Message
                </label>

                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows="6"
                  placeholder="Write your message here..."
                  className="w-full p-4 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4A017] resize-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-3 bg-[#1B2A4A] text-white px-8 py-4 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300"
              >
                Send Message
                <Send size={18} />
              </button>

              <p className="text-sm text-gray-500">
                Your email application will open with your message ready to send.
              </p>

            </form>
          </div>

        </div>
      </section>

      {/* Location Section */}
      <section className="bg-[#F5F5F5] py-16 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-[#1B2A4A] mb-4">
            Visit Our School
          </h2>

          <p className="text-gray-600 mb-8">
            We welcome parents and prospective families to visit us in Orange Farm.
          </p>

          <a
            href="https://www.google.com/maps/search/?api=1&query=Masibambane+College+Orange+Farm"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-[#1B2A4A] text-white px-8 py-3 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300"
          >
            Get Directions
          </a>
        </div>
      </section>

    </div>
  )
}

export default Contact
