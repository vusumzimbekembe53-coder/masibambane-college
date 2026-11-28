
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function GalleryManagement() {
  const fileInputRef = useRef(null)

  const [images, setImages] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])
  const [captions, setCaptions] = useState({})
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fetchImages = async () => {
    try {
      const response = await fetch(`${API_URL}/api/gallery`)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load gallery images.')
      }

      setImages(data.images || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchImages()
  }, [])

  const handleFileSelection = (event) => {
    const files = Array.from(event.target.files || [])

    setError('')
    setMessage('')

    const validFiles = files.filter((file) => {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp']

      return validTypes.includes(file.type) &&
        file.size <= 5 * 1024 * 1024
    })

    if (validFiles.length !== files.length) {
      setError('Some files were skipped. Only JPG, PNG and WebP images up to 5MB are allowed.')
    }

    setSelectedFiles(validFiles)
    setCaptions({})
  }

  const removeSelectedFile = (index) => {
    setSelectedFiles((previous) =>
      previous.filter((_, fileIndex) => fileIndex !== index)
    )

    setCaptions((previous) => {
      const updated = { ...previous }
      delete updated[index]
      return updated
    })

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleUpload = async () => {
    if (!selectedFiles.length) {
      setError('Please select at least one photograph.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    let successfulUploads = 0
    let failedUploads = 0

    for (let index = 0; index < selectedFiles.length; index++) {
      const formData = new FormData()

      formData.append('image', selectedFiles[index])
      formData.append('caption', captions[index] || '')

      try {
        const response = await fetch(`${API_URL}/api/gallery`, {
          method: 'POST',
          credentials: 'include',
          body: formData
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Upload failed.')
        }

        successfulUploads++
      } catch (err) {
        failedUploads++
        console.error(`Upload failed for ${selectedFiles[index].name}:`, err)
      }
    }

    setSelectedFiles([])
    setCaptions({})

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    await fetchImages()

    if (successfulUploads > 0) {
      setMessage(`${successfulUploads} photograph(s) uploaded successfully.`)
    }

    if (failedUploads > 0) {
      setError(`${failedUploads} photograph(s) could not be uploaded. Please try again.`)
    }

    setUploading(false)
  }

  const handleDelete = async (imageId) => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this photograph?'
    )

    if (!confirmed) return

    setDeletingId(imageId)
    setError('')
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/api/gallery/${imageId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete photograph.')
      }

      setImages((previous) =>
        previous.filter((image) => image._id !== imageId)
      )

      setMessage('Photograph deleted successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">

      <header className="bg-[#1B2A4A] text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl font-bold">
              Masibambane College
            </h1>
            <p className="text-sm text-gray-300">
              Gallery Management
            </p>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/admin/dashboard"
              className="text-sm hover:text-[#D4A017] transition"
            >
              ← Back to Dashboard
            </Link>

            <Link
              to="/gallery"
              className="text-sm hover:text-[#D4A017] transition"
            >
              View Public Gallery
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        <div className="mb-8">
          <p className="text-sm text-gray-500">
            Administration / Gallery Management
          </p>

          <h2 className="text-3xl font-bold text-[#1B2A4A] mt-2">
            Manage School Gallery
          </h2>

          <p className="text-gray-600 mt-2">
            Upload and manage photographs displayed on the public school website.
          </p>
        </div>

        {message && (
          <div className="mb-6 rounded-lg bg-green-100 border border-green-200 text-green-800 p-4">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg bg-red-100 border border-red-200 text-red-700 p-4">
            {error}
          </div>
        )}

        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-10">

          <h3 className="text-xl font-bold text-[#1B2A4A] mb-2">
            Upload Photographs
          </h3>

          <p className="text-sm text-gray-500 mb-5">
            Select one or more JPG, PNG or WebP images. Each image must be 5MB or smaller.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileSelection}
            className="block w-full text-sm text-gray-600 file:mr-4 file:py-3 file:px-5 file:rounded-lg file:border-0 file:bg-[#1B2A4A] file:text-white file:font-semibold hover:file:bg-[#293D66] cursor-pointer"
          />

          {selectedFiles.length > 0 && (
            <div className="mt-6">
              <h4 className="font-semibold text-[#1B2A4A] mb-4">
                Selected photographs ({selectedFiles.length})
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {selectedFiles.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="border border-gray-200 rounded-xl p-3"
                  >
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-44 object-cover rounded-lg"
                    />

                    <p className="text-sm font-medium text-gray-700 mt-3 break-all">
                      {file.name}
                    </p>

                    <input
                      type="text"
                      maxLength={200}
                      placeholder="Enter photograph caption (optional)"
                      value={captions[index] || ''}
                      onChange={(event) =>
                        setCaptions((previous) => ({
                          ...previous,
                          [index]: event.target.value
                        }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                    />

                    <button
                      type="button"
                      onClick={() => removeSelectedFile(index)}
                      disabled={uploading}
                      className="text-sm text-red-600 font-semibold mt-3 hover:text-red-800 disabled:opacity-50"
                    >
                      Remove selection
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleUpload}
                disabled={uploading}
                className="mt-6 bg-[#D4A017] text-[#1B2A4A] px-6 py-3 rounded-lg font-bold hover:bg-yellow-500 transition disabled:opacity-50"
              >
                {uploading ? 'Uploading photographs...' : `Upload ${selectedFiles.length} Photograph(s)`}
              </button>
            </div>
          )}
        </section>

        <section>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-6">
            <div>
              <h3 className="text-2xl font-bold text-[#1B2A4A]">
                Gallery Photographs
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {images.length} photograph(s) stored in the online gallery.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-xl p-10 text-center text-gray-500">
              Loading photographs...
            </div>
          ) : images.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center text-gray-500">
              No uploaded photographs yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {images.map((image) => (
                <div
                  key={image._id}
                  className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"
                >
                  <img
                    src={image.imageUrl}
                    alt={image.caption || 'Masibambane College'}
                    className="w-full h-52 object-cover"
                  />

                  <div className="p-4">
                    <p className="text-sm text-gray-700 min-h-10">
                      {image.caption || 'No caption'}
                    </p>

                    <p className="text-xs text-gray-400 mt-2">
                      {image.createdAt
                        ? new Date(image.createdAt).toLocaleDateString()
                        : ''}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleDelete(image._id)}
                      disabled={deletingId === image._id}
                      className="w-full mt-4 bg-red-50 text-red-700 border border-red-100 rounded-lg py-2 font-semibold text-sm hover:bg-red-100 transition disabled:opacity-50"
                    >
                      {deletingId === image._id ? 'Deleting...' : 'Delete Photograph'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  )
}

export default GalleryManagement
