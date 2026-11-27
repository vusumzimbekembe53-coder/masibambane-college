
import { Link } from 'react-router-dom'
import image1 from '../../assets/1.jpg'
import image2 from '../../assets/2.jpg'

function About() {
  return (
    <div className="bg-white text-[#333333]">

      {/* Page Hero */}
      <section className="bg-[#1B2A4A] text-white py-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-[#D4A017] uppercase tracking-[3px] font-semibold mb-4">
            Discover Our School
          </p>

          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            About Masibambane College
          </h1>

          <p className="text-gray-300 text-lg max-w-3xl mx-auto leading-relaxed">
            Inspiring excellence, creating opportunities and building
            brighter futures through education.
          </p>
        </div>
      </section>

      {/* Introduction */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-14 items-center">

          <div>
            <p className="text-[#D4A017] font-semibold uppercase tracking-widest mb-3">
              Who We Are
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-6">
              Education That Opens Doors
            </h2>

            <p className="text-gray-600 leading-relaxed mb-5">
              Masibambane College is an independent school located in
              Orange Farm, Gauteng, providing education from Grade R
              to Grade 12.
            </p>

            <p className="text-gray-600 leading-relaxed mb-5">
              The school is committed to providing learners with
              opportunities to grow academically, socially and personally
              in a supportive learning environment.
            </p>

            <p className="text-gray-600 leading-relaxed">
              Through education, discipline and a commitment to excellence,
              Masibambane College aims to prepare learners for further
              education and the opportunities of the future.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <img
              src={image1}
              alt="Masibambane College"
              className="w-full h-64 object-cover rounded-xl shadow-lg"
            />

            <img
              src={image2}
              alt="Masibambane College learners and school community"
              className="w-full h-72 object-cover rounded-xl shadow-lg mt-10"
            />
          </div>

        </div>
      </section>

      {/* Our History */}
      <section className="py-20 bg-[#F5F5F5] px-6">
        <div className="max-w-5xl mx-auto text-center">

          <p className="text-[#D4A017] font-semibold uppercase tracking-widest mb-3">
            Our Journey
          </p>

          <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-8">
            A Proud History Since 1996
          </h2>

          <div className="bg-white rounded-2xl p-8 md:p-12 shadow-sm">
            <p className="text-5xl md:text-6xl font-bold text-[#D4A017] mb-6">
              1996
            </p>

            <p className="text-gray-600 text-lg leading-relaxed mb-5">
              Masibambane College was established on 2 September 1996,
              with a vision of creating educational opportunities for
              children in the Orange Farm community.
            </p>

            <p className="text-gray-600 leading-relaxed">
              What began as a small learning community has grown into
              a school serving learners from Grade R to Grade 12.
              Its journey reflects a continued commitment to education
              and the development of future generations.
            </p>
          </div>

        </div>
      </section>

      {/* Vision and Mission */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">

          <div className="text-center mb-14">
            <p className="text-[#D4A017] font-semibold uppercase tracking-widest mb-3">
              What Guides Us
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A]">
              Our Vision and Mission
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">

            <div className="bg-[#1B2A4A] text-white rounded-2xl p-10">
              <h3 className="text-2xl font-bold text-[#D4A017] mb-5">
                Our Vision
              </h3>

              <p className="text-gray-200 leading-relaxed">
                To create an environment where learners are empowered
                through education to achieve their potential and contribute
                positively to society.
              </p>
            </div>

            <div className="bg-[#F5F5F5] rounded-2xl p-10 border-t-4 border-[#D4A017]">
              <h3 className="text-2xl font-bold text-[#1B2A4A] mb-5">
                Our Mission
              </h3>

              <p className="text-gray-600 leading-relaxed">
                To provide quality education in a supportive environment
                that encourages academic achievement, personal development,
                responsibility and lifelong learning.
              </p>
            </div>

          </div>

          <p className="text-sm text-gray-500 text-center mt-6">
            Vision and mission statements are proposed website copy and
            should be confirmed by the school before publication.
          </p>

        </div>
      </section>

      {/* Educational Approach */}
      <section className="py-20 bg-[#F5F5F5] px-6">
        <div className="max-w-7xl mx-auto">

          <div className="text-center mb-14">
            <p className="text-[#D4A017] font-semibold uppercase tracking-widest mb-3">
              Our Commitment
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A]">
              Supporting Every Learner
            </h2>

            <p className="text-gray-600 mt-4 max-w-2xl mx-auto">
              We believe that education goes beyond the classroom.
              It is about developing knowledge, confidence and character.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">

            {[
              {
                title: 'Academic Development',
                description:
                  'Encouraging learners to develop knowledge, skills and a strong foundation for future success.'
              },
              {
                title: 'Personal Growth',
                description:
                  'Supporting confidence, responsibility, discipline and positive relationships.'
              },
              {
                title: 'Future Opportunities',
                description:
                  'Preparing learners for further studies, careers and meaningful participation in society.'
              }
            ].map((item, index) => (
              <div
                key={index}
                className="bg-white rounded-xl p-8 shadow-sm border-b-4 border-[#D4A017] hover:shadow-lg transition"
              >
                <h3 className="text-xl font-bold text-[#1B2A4A] mb-4">
                  {item.title}
                </h3>

                <p className="text-gray-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}

          </div>

        </div>
      </section>

      {/* Admissions CTA */}
      <section className="bg-[#D4A017] py-16 px-6">
        <div className="max-w-5xl mx-auto text-center">

          <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-4">
            Become Part of Our School Community
          </h2>

          <p className="text-[#1B2A4A] text-lg mb-8">
            Discover the opportunities available at Masibambane College.
          </p>

          <Link
            to="/apply"
            className="inline-block bg-[#1B2A4A] text-white px-8 py-3 rounded-md font-semibold hover:bg-white hover:text-[#1B2A4A] transition duration-300"
          >
            Explore Admissions
          </Link>

        </div>
      </section>

    </div>
  )
}

export default About
