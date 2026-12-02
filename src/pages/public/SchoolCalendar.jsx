
import { useState } from 'react'
import { CalendarDays, Clock, GraduationCap } from 'lucide-react'

const terms = [
  {
    name: 'Term 1',
    period: 'January – March 2027',
    events: [
      ['11 January', 'Staff Return'],
      ['12 January', 'Grade 8 / New Learners Induction (High School)'],
      ['13 January', 'School Opens for Learners'],
      ['16 January', 'Parent / Teacher Orientation'],
      ['23 January', 'High School Prize Giving'],
      ['2 February', 'Junior Primary Athletics Interhouse'],
      ['3 February', 'Senior Primary Athletics Interhouse'],
      ['4 February', 'Grade 8–10 Athletics Interhouse'],
      ['12 February', "Valentine's Day (Civvies)"],
      ['20 February', 'Parent Meeting & PA AGM'],
      ['6 March', 'Family Fun Day'],
      ['19 March', 'School Closes']
    ]
  },
  {
    name: 'Term 2',
    period: 'April – June 2027',
    events: [
      ['6 April', 'Staff Return'],
      ['7 April', 'School Opens'],
      ['10 April', 'Parent / Teacher Consultation'],
      ['26 April', 'Special Holiday'],
      ['27 April', 'Public Holiday'],
      ['29 April', 'Tourism Trip (Grades 10, 11 & 12)'],
      ['18 May', 'Junior Primary Interhouse Cross Country'],
      ['19 May', 'Senior Primary Interhouse Cross Country'],
      ['29 May', 'Founders Day'],
      ['1 June', 'Boys 2 Men (Celebrating Fathers)'],
      ['16 June', 'Public Holiday'],
      ['25 June', 'School Closes']
    ]
  },
  {
    name: 'Term 3',
    period: 'July – September 2027',
    events: [
      ['20 July', 'Staff Return'],
      ['21 July', 'School Opens'],
      ['24 July', 'Parent / Teacher Consultation'],
      ['6 August', 'Doek on Fleek (Celebrating Women)'],
      ['9 August', 'Public Holiday'],
      ['14 August', 'Nelson Mandela Sports Festival'],
      ['3 September', 'Grade 7 Market Day'],
      ['8 September', 'Senior Primary Excursions'],
      ['9 September', 'Junior Primary Excursions'],
      ['11 September', 'PA Budget Meeting'],
      ['15–17 September', 'Grade 6 & Grade 11 Camp'],
      ['18 September', 'PA Budget Feedback'],
      ['21 September', 'St Johns & Masibambane College Heritage Day Celebration'],
      ['22 September', 'School Closes'],
      ['24 September', 'Matric Dance']
    ]
  },
  {
    name: 'Term 4',
    period: 'October – December 2027',
    events: [
      ['5 October', 'School Opens'],
      ['9 October', 'PA Meeting'],
      ['14 October', 'Matric Valediction'],
      ['29 October', 'Mini Soccer & Netball Festival'],
      ['24 November', 'Junior Primary Prize Giving & Graduation'],
      ['25 November', 'Senior Primary Prize Giving'],
      ['26 November', 'Junior & Senior Primary Open Day'],
      ['1 December', 'Learners Close & Report Collection'],
      ['2 December', 'Staff Closes']
    ]
  }
]

function SchoolCalendar() {
  const [activeTerm, setActiveTerm] = useState(0)

  const selectedTerm = terms[activeTerm]

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero */}
      <section className="bg-[#1B2A4A] text-white py-20 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <CalendarDays className="mx-auto text-[#D4A017] mb-5" size={52} />

          <p className="text-[#D4A017] uppercase tracking-[0.3em] text-sm font-bold mb-4">
            Masibambane College
          </p>

          <h1 className="text-4xl md:text-6xl font-bold mb-5">
            School Calendar 2027
          </h1>

          <p className="text-gray-200 text-lg max-w-2xl mx-auto">
            Important school dates, term schedules and events.
            Plan ahead and stay connected with everything happening
            at Masibambane College.
          </p>
        </div>
      </section>

      {/* Calendar Content */}
      <section className="max-w-6xl mx-auto px-4 py-14">

        {/* Term Selector */}
        <div className="text-center mb-10">
          <p className="text-[#D4A017] uppercase tracking-widest text-sm font-bold mb-2">
            Academic Year
          </p>

          <h2 className="text-3xl font-bold text-[#1B2A4A] mb-3">
            2027 Term Dates & Events
          </h2>

          <p className="text-gray-600">
            Select a school term to view its important dates.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {terms.map((term, index) => (
            <button
              key={term.name}
              onClick={() => setActiveTerm(index)}
              className={`p-4 rounded-xl border-2 font-bold transition ${
                activeTerm === index
                  ? 'bg-[#1B2A4A] border-[#1B2A4A] text-white shadow-lg'
                  : 'bg-white border-gray-200 text-[#1B2A4A] hover:border-[#D4A017]'
              }`}
            >
              <CalendarDays
                className={`mx-auto mb-2 ${
                  activeTerm === index ? 'text-[#D4A017]' : 'text-gray-400'
                }`}
                size={25}
              />
              <span className="block">{term.name}</span>
              <span className={`text-xs font-normal ${
                activeTerm === index ? 'text-gray-300' : 'text-gray-500'
              }`}>
                {term.period}
              </span>
            </button>
          ))}
        </div>

        {/* Selected Term */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

          <div className="bg-[#1B2A4A] text-white p-6 md:p-8">
            <div className="flex items-center gap-3">
              <GraduationCap className="text-[#D4A017]" size={34} />
              <div>
                <h3 className="text-2xl font-bold">
                  {selectedTerm.name}
                </h3>
                <p className="text-gray-300 text-sm">
                  {selectedTerm.period}
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {selectedTerm.events.map(([date, event], index) => (
              <div
                key={`${date}-${event}`}
                className="p-5 md:px-8 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-gray-50 transition"
              >
                <div className="sm:w-36 shrink-0">
                  <span className="inline-flex items-center gap-2 bg-[#D4A017]/10 text-[#1B2A4A] px-3 py-2 rounded-lg font-bold text-sm">
                    <Clock size={15} className="text-[#B1840D]" />
                    {date}
                  </span>
                </div>

                <div className="flex-1">
                  <p className="font-semibold text-gray-800">
                    {event}
                  </p>
                </div>

                {index === selectedTerm.events.length - 1 &&
                  event.toLowerCase().includes('closes') && (
                    <span className="text-xs bg-red-50 text-red-700 px-3 py-1 rounded-full font-semibold">
                      Term Closing
                    </span>
                  )}
              </div>
            ))}
          </div>

        </div>

        {/* Important Notice */}
        <div className="mt-10 bg-[#1B2A4A] rounded-2xl p-6 md:p-8 text-white">
          <h3 className="text-xl font-bold text-[#D4A017] mb-3">
            Important Information
          </h3>

          <p className="text-gray-200 leading-relaxed">
            Dates and events are based on the 2027 school calendar
            supplied by Masibambane College. Further details about
            individual events will be communicated to parents closer
            to the time.
          </p>
        </div>

      </section>
    </div>
  )
}

export default SchoolCalendar
