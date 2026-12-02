
import { useState } from 'react'
import { BookOpen, CheckCircle, Info, GraduationCap } from 'lucide-react'

const feeData = [
  {
    grade: 'Grade R–6',
    annual: 'R17,673',
    monthly: 'R1,767',
    discounted: 'R15,906'
  },
  {
    grade: 'Grade 7',
    annual: 'R17,927',
    monthly: 'R1,793',
    discounted: 'R16,134'
  },
  {
    grade: 'Grades 8–9',
    annual: 'R19,610',
    monthly: 'R1,961',
    discounted: 'R17,649'
  },
  {
    grade: 'Grades 10–12',
    annual: 'R20,148',
    monthly: 'R2,015',
    discounted: 'R18,133'
  }
]

const included = [
  'Educational and sporting equipment',
  'Qualified social worker',
  'On-site emergency medical assistance',
  'Textbooks (school property) and welcome stationery pack',
  'Extra-mural activities',
  'Transport for academic and extra-mural participation',
  'Campus maintenance, safety and security'
]

const excluded = [
  'School uniform (available from the Uniform Shop on school premises)',
  'Leadership camps and excursions (charged separately)',
  'Other educational tours',
  'Replacement stationery and textbooks'
]

function SchoolFees() {
  const [showDetails, setShowDetails] = useState(true)

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero */}
      <section className="bg-[#1B2A4A] text-white py-20 px-4 text-center">
        <GraduationCap className="mx-auto text-[#D4A017] mb-5" size={55} />

        <p className="text-[#D4A017] uppercase tracking-[0.3em] text-sm font-bold mb-4">
          Masibambane College
        </p>

        <h1 className="text-4xl md:text-6xl font-bold mb-5">
          School Fees 2027
        </h1>

        <p className="text-gray-200 text-lg max-w-2xl mx-auto">
          Find information about our annual school fees, monthly
          payments and available annual payment discounts.
        </p>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-14">

        {/* Introduction */}
        <div className="text-center mb-10">
          <p className="text-[#D4A017] uppercase tracking-widest text-sm font-bold mb-2">
            Planning for 2027
          </p>

          <h2 className="text-3xl font-bold text-[#1B2A4A] mb-3">
            2027 Fee Structure
          </h2>

          <p className="text-gray-600 max-w-2xl mx-auto">
            Below is the school fee structure for the 2027 academic year.
            Please contact the school office if you need assistance.
          </p>
        </div>

        {/* Discount Notice */}
        <div className="bg-[#1B2A4A] text-white rounded-2xl p-6 md:p-8 mb-10">
          <div className="flex flex-col md:flex-row md:items-center gap-5">
            <div className="bg-[#D4A017] rounded-full p-4 w-fit">
              <CheckCircle size={32} className="text-[#1B2A4A]" />
            </div>

            <div>
              <p className="text-[#D4A017] font-bold uppercase tracking-wider text-sm mb-2">
                Annual Payment Discount
              </p>

              <h3 className="text-2xl font-bold mb-2">
                Save 10% on your 2027 school fees
              </h3>

              <p className="text-gray-200">
                A 10% discount on the total annual school fees is available
                when the discounted amount is paid before 28 February 2027.
              </p>
            </div>
          </div>
        </div>

        {/* Fees Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-12">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-xl font-bold text-[#1B2A4A]">
              2027 Annual School Fees
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              All amounts are in South African Rand (ZAR).
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead className="bg-[#1B2A4A] text-white">
                <tr>
                  <th className="p-4">Grade</th>
                  <th className="p-4">Annual Fees</th>
                  <th className="p-4">Monthly Total</th>
                  <th className="p-4 text-[#D4A017]">Discounted 2027</th>
                </tr>
              </thead>

              <tbody>
                {feeData.map((fee) => (
                  <tr key={fee.grade} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-4 font-bold text-[#1B2A4A]">
                      {fee.grade}
                    </td>

                    <td className="p-4 font-semibold text-gray-800">
                      {fee.annual}
                    </td>

                    <td className="p-4 text-gray-700">
                      {fee.monthly}
                    </td>

                    <td className="p-4 font-bold text-green-700">
                      {fee.discounted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="p-4 text-xs text-gray-500">
            Monthly amounts are displayed as supplied by the school.
            Please confirm payment arrangements with the school office.
          </p>
        </div>

        {/* Included and Excluded */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">

          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <BookOpen className="text-[#D4A017]" size={28} />

              <h3 className="text-xl font-bold text-[#1B2A4A]">
                Fees Include
              </h3>
            </div>

            <ul className="space-y-4">
              {included.map((item) => (
                <li key={item} className="flex gap-3 text-gray-700">
                  <CheckCircle className="text-green-600 shrink-0 mt-1" size={18} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <Info className="text-[#D4A017]" size={28} />

              <h3 className="text-xl font-bold text-[#1B2A4A]">
                Fees Exclude
              </h3>
            </div>

            <ul className="space-y-4">
              {excluded.map((item) => (
                <li key={item} className="flex gap-3 text-gray-700">
                  <span className="text-red-500 font-bold shrink-0">×</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Payment Information */}
        <div className="bg-[#1B2A4A] rounded-2xl p-6 md:p-8 text-white">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full flex items-center justify-between text-left"
          >
            <span className="text-xl font-bold text-[#D4A017]">
              Important Fee Information
            </span>

            <span className="text-2xl">
              {showDetails ? '−' : '+'}
            </span>
          </button>

          {showDetails && (
            <div className="mt-5 border-t border-white/20 pt-5">
              <p className="text-gray-200 leading-relaxed">
                Parents and guardians are encouraged to settle school fees
                according to the school's payment arrangements. For
                questions about accounts, payment options or fee discounts,
                please contact the school office.
              </p>
            </div>
          )}
        </div>

        {/* Contact */}
        <div className="text-center mt-12">
          <h3 className="text-2xl font-bold text-[#1B2A4A] mb-3">
            Need More Information?
          </h3>

          <p className="text-gray-600 mb-6">
            Contact Masibambane College for assistance with school fees.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <a
              href="tel:0118501013"
              className="bg-[#1B2A4A] text-white px-7 py-3 rounded-lg font-semibold hover:bg-[#263d69] transition"
            >
              Call 011 850 1013
            </a>

            <a
              href="mailto:pa@masibambanecollege.co.za"
              className="bg-[#D4A017] text-[#1B2A4A] px-7 py-3 rounded-lg font-semibold hover:bg-yellow-500 transition"
            >
              Email the School
            </a>
          </div>
        </div>

      </main>
    </div>
  )
}

export default SchoolFees
