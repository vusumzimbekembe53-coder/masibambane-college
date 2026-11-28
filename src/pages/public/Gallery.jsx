
import { useEffect, useState } from 'react'

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000'

function Gallery() {
  const [selectedImage, setSelectedImage] = useState(null)
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [galleryError, setGalleryError] = useState('')

  // Fetch photographs from MongoDB and Cloudinary
  useEffect(() => {
    const controller = new AbortController()

    const fetchGalleryImages = async () => {
      try {
        const response = await fetch(`${API_URL}/api/gallery`, {
          method: 'GET',
          signal: controller.signal
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load gallery photographs.')
        }

        setImages(
          Array.isArray(data.images)
            ? data.images.map((image) => ({
                id: image._id,
                src: image.imageUrl,
                title: image.caption || 'Masibambane College'
              }))
            : []
        )

        setGalleryError('')
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Gallery loading error:', error)
          setGalleryError(
            'Unable to load school photographs. Please try again later.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchGalleryImages()

    return () => controller.abort()
  }, [])

  // Close image viewer using Escape
  useEffect(() => {
    if (!selectedImage) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedImage(null)
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedImage])

  return (
    <main className="bg-white min-h-screen">

      {/* HERO SECTION */}
      <section
        className="relative min-h-[480px] md:min-h-[560px] flex items-center justify-center bg-cover bg-center"
        style={{
          backgroundImage: images.length > 0
            ? `linear-gradient(rgba(16, 28, 50, 0.78), rgba(16, 28, 50, 0.78)), url("${images[0].src}")`
            : 'linear-gradient(135deg, #1B2A4A, #101C32)'
        }}
      >
        <div className="absolute inset-0 bg-[#101C32]/20" />

        <div className="relative z-10 max-w-5xl mx-auto px-6 py-24 text-center text-white">

          <div className="inline-flex items-center gap-3 mb-7">
            <span className="w-10 h-[2px] bg-[#D4A017]" />

            <p className="text-[#D4A017] uppercase tracking-[4px] text-xs md:text-sm font-bold">
              Care and Excellence
            </p>

            <span className="w-10 h-[2px] bg-[#D4A017]" />
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold leading-tight mb-7">
            Life at
            <span className="block text-[#D4A017]">
              Masibambane College
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-gray-200 text-base md:text-xl leading-relaxed">
            Discover the people, experiences and special moments
            that make our school community unique.
          </p>

          <div className="mt-10">
            <a
              href="#school-gallery"
              className="inline-flex items-center justify-center bg-[#D4A017] text-[#1B2A4A] px-9 py-4 font-bold rounded-md hover:bg-white transition duration-300 shadow-lg"
            >
              Explore Our Gallery
              <span className="ml-3 text-xl">↓</span>
            </a>
          </div>

          <p className="mt-12 text-white/70 text-xs md:text-sm tracking-[3px] uppercase">
            CARE AND EXCELLENCE
          </p>

        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="py-16 md:py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">

          <p className="text-[#D4A017] uppercase tracking-[3px] font-bold text-xs md:text-sm mb-4">
            Our Memories • Our Community • Our Future
          </p>

          <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-6">
            More Than Just a School
          </h2>

          <div className="w-16 h-1 bg-[#D4A017] mx-auto mb-7 rounded-full" />

          <p className="text-gray-600 text-base md:text-lg leading-8">
            Every photograph tells a story. Explore moments of learning,
            growth, achievement and togetherness at Masibambane College.
            These memories reflect the spirit of our learners, educators
            and the entire school community.
          </p>

        </div>
      </section>

      {/* GALLERY SECTION */}
      <section
        id="school-gallery"
        className="bg-[#F7F8FA] py-16 md:py-20 px-5 md:px-8"
      >
        <div className="max-w-7xl mx-auto">

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-12">

            <div>
              <p className="text-[#D4A017] uppercase tracking-[3px] font-bold text-xs md:text-sm mb-3">
                Capturing Our Journey
              </p>

              <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A]">
                Our School Gallery
              </h2>

              <p className="text-gray-500 mt-3">
                A collection of moments worth remembering.
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg px-5 py-3 shadow-sm">
              <p className="text-sm text-gray-500">
                Photographs
              </p>

              <p className="text-2xl font-bold text-[#1B2A4A]">
                {images.length}
              </p>
            </div>

          </div>

          {loading && (
            <p className="text-center text-gray-500 mb-8">
              Loading school photographs...
            </p>
          )}

          {galleryError && (
            <p className="text-center text-red-600 mb-8">
              {galleryError}
            </p>
          )}

          {!loading && !galleryError && images.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">

              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImage(image)}
                  aria-label={`View ${image.title}`}
                  className="group relative text-left bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 focus:outline-none focus:ring-4 focus:ring-[#D4A017]"
                >

                  <div className="relative h-[280px] sm:h-[320px] md:h-[350px] overflow-hidden bg-gray-200">

                    <img
                      src={image.src}
                      alt={image.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-[#101C32]/90 via-[#101C32]/10 to-transparent opacity-80 group-hover:opacity-100 transition duration-500" />

                    <div className="absolute top-4 left-4 bg-[#1B2A4A]/80 text-white text-xs font-semibold px-3 py-2 rounded-md backdrop-blur-sm">
                      {String(index + 1).padStart(2, '0')}
                    </div>

                    <div className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-[#D4A017] text-[#1B2A4A] opacity-0 group-hover:opacity-100 transition duration-300">
                      <span className="text-xl">↗</span>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 p-6">

                      <h3 className="text-white text-xl font-bold mb-2">
                        {image.title}
                      </h3>

                      <div className="flex items-center justify-between">

                        <p className="text-[#D4A017] text-sm font-medium">
                          View photograph
                        </p>

                        <span className="text-white text-xl group-hover:translate-x-2 transition-transform duration-300">
                          →
                        </span>

                      </div>

                    </div>

                  </div>

                </button>
              ))}

            </div>
          )}

          {!loading && !galleryError && images.length === 0 && (
            <div className="text-center py-16">
              <h3 className="text-xl font-bold text-[#1B2A4A]">
                No photographs available
              </h3>

              <p className="text-gray-500 mt-3">
                School photographs will appear here.
              </p>
            </div>
          )}

        </div>
      </section>

      {/* SCHOOL MOTTO SECTION */}
      <section className="bg-[#1B2A4A] py-16 md:py-20 px-6">

        <div className="max-w-4xl mx-auto text-center">

          <p className="text-[#D4A017] uppercase tracking-[4px] text-xs md:text-sm font-semibold mb-5">
            The Values That Guide Us
          </p>

          <h2 className="text-3xl md:text-5xl font-bold text-white leading-tight">
            CARE AND
            <span className="block text-[#D4A017] mt-2">
              EXCELLENCE
            </span>
          </h2>

          <div className="w-16 h-1 bg-[#D4A017] mx-auto mt-8 mb-7 rounded-full" />

          <p className="text-gray-300 text-base md:text-lg leading-8">
            Every learner has a story. Every achievement matters.
            Together, we continue building a community where
            learning, opportunity and excellence come together.
          </p>

        </div>

      </section>

      {/* CONTACT SECTION */}
      <section className="py-16 md:py-20 px-6 bg-white">

        <div className="max-w-5xl mx-auto bg-[#F7F8FA] border border-gray-100 rounded-2xl p-8 md:p-14 text-center shadow-sm">

          <p className="text-[#D4A017] uppercase tracking-[3px] text-xs md:text-sm font-bold mb-4">
            Become Part of Our Story
          </p>

          <h2 className="text-3xl md:text-4xl font-bold text-[#1B2A4A] mb-5">
            Your Future Starts Here
          </h2>

          <p className="text-gray-600 max-w-2xl mx-auto leading-8 mb-9">
            Discover the opportunities and experiences available
            at Masibambane College. We would love to hear from you.
          </p>

          <a
            href="/contact"
            className="inline-flex items-center justify-center bg-[#1B2A4A] text-white px-9 py-4 rounded-md font-bold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300 shadow-md"
          >
            Get in Touch
            <span className="ml-3">→</span>
          </a>

        </div>

      </section>

      {/* IMAGE LIGHTBOX */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] bg-[#07101F]/95 backdrop-blur-sm flex items-center justify-center p-4 md:p-10"
          onClick={() => setSelectedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Photograph viewer"
        >

          <button
            type="button"
            onClick={() => setSelectedImage(null)}
            className="absolute top-5 right-5 md:top-8 md:right-8 w-12 h-12 rounded-full bg-white/10 text-white text-3xl hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300"
            aria-label="Close image viewer"
          >
            &times;
          </button>

          <div
            className="max-w-6xl w-full text-center"
            onClick={(event) => event.stopPropagation()}
          >

            <img
              src={selectedImage.src}
              alt={selectedImage.title}
              className="max-w-full max-h-[75vh] mx-auto object-contain rounded-lg shadow-2xl"
            />

            <h3 className="text-white text-xl md:text-2xl font-bold mt-6">
              {selectedImage.title}
            </h3>

            <p className="text-[#D4A017] text-sm mt-2 tracking-widest uppercase">
              Masibambane College
            </p>

          </div>

        </div>
      )}

    </main>
  )
}

export default Gallery
