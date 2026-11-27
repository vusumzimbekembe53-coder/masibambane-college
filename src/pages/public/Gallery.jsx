
import { useState } from 'react'

import heroImage from '../../assets/hero.jpg'
import image1 from '../../assets/1.jpg'
import image2 from '../../assets/2.jpg'
import image3 from '../../assets/3.jpg'
import image4 from '../../assets/4.jpg'
import image5 from '../../assets/5.jpg'
import image6 from '../../assets/6.jpg'
import image7 from '../../assets/7.jpg'
import image8 from '../../assets/8.jpg'
import image9 from '../../assets/9.jpg'
import image10 from '../../assets/10.jpg'

function Gallery() {
  const [selectedImage, setSelectedImage] = useState(null)

  const images = [
    { src: heroImage, title: 'Masibambane College' },
    { src: image1, title: 'Our School Community' },
    { src: image2, title: 'Learning at Masibambane' },
    { src: image3, title: 'School Life' },
    { src: image4, title: 'Our Learners' },
    { src: image5, title: 'School Activities' },
    { src: image6, title: 'Memorable Moments' },
    { src: image7, title: 'Growing Together' },
    { src: image8, title: 'Our School Environment' },
    { src: image9, title: 'Celebrating Excellence' },
    { src: image10, title: 'Building Futures' }
  ]

  return (
    <div className="bg-white min-h-screen">

      {/* Gallery Hero */}
      <section className="bg-[#1B2A4A] text-white py-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-[#D4A017] uppercase tracking-[3px] font-semibold mb-4">
            Our School in Pictures
          </p>

          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            School Gallery
          </h1>

          <p className="text-gray-300 text-lg max-w-2xl mx-auto">
            A glimpse into the Masibambane College community,
            our learning environment and school life.
          </p>
        </div>
      </section>

      {/* Gallery Images */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">

          <div className="text-center mb-12">
            <p className="text-[#D4A017] uppercase tracking-widest font-semibold">
              Moments That Matter
            </p>

            <h2 className="text-3xl font-bold text-[#1B2A4A] mt-3">
              Explore Our Gallery
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {images.map((image, index) => (
              <button
                key={index}
                onClick={() => setSelectedImage(image)}
                className="group relative overflow-hidden rounded-xl shadow-md text-left focus:outline-none focus:ring-4 focus:ring-[#D4A017]"
              >
                <img
                  src={image.src}
                  alt={image.title}
                  loading="lazy"
                  className="w-full h-80 object-cover group-hover:scale-105 transition duration-500"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#1B2A4A]/80 via-transparent to-transparent opacity-90" />

                <div className="absolute bottom-0 left-0 p-6">
                  <h3 className="text-white text-xl font-bold">
                    {image.title}
                  </h3>

                  <p className="text-[#D4A017] text-sm mt-2">
                    Click to view image
                  </p>
                </div>
              </button>
            ))}
          </div>

        </div>
      </section>

      {/* Image Viewer */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-6"
          onClick={() => setSelectedImage(null)}
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-6 right-6 text-white text-4xl hover:text-[#D4A017]"
            aria-label="Close image viewer"
          >
            &times;
          </button>

          <img
            src={selectedImage.src}
            alt={selectedImage.title}
            className="max-w-full max-h-[85vh] object-contain rounded-lg"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}

      {/* Gallery CTA */}
      <section className="bg-[#F5F5F5] py-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-[#1B2A4A] mb-4">
            Be Part of Our Story
          </h2>

          <p className="text-gray-600 mb-8">
            Discover the opportunities and experiences available
            at Masibambane College.
          </p>

          <a
            href="/contact"
            className="inline-block bg-[#1B2A4A] text-white px-8 py-3 rounded-md font-semibold hover:bg-[#D4A017] hover:text-[#1B2A4A] transition duration-300"
          >
            Get in Touch
          </a>
        </div>
      </section>

    </div>
  )
}

export default Gallery
