
import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const emptyAnnouncement = {
  title: '',
  content: '',
  category: 'General',
  audience: 'Everyone',
  status: 'Draft',
  publishDate: new Date().toISOString().slice(0, 16),
  expiryDate: ''
}

function AnnouncementManagement() {
  const [announcements, setAnnouncements] = useState([])
  const [formData, setFormData] = useState(emptyAnnouncement)

  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ================================
  // API REQUEST
  // ================================

  const request = async (path, options = {}) => {
    const response = await fetch(
      `${API_URL}/api/announcements${path}`,
      {
        credentials: 'include',
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.')
    }

    return data
  }

  // ================================
  // LOAD ANNOUNCEMENTS
  // ================================

  const loadAnnouncements = async () => {
    try {
      setError('')

      const data = await request('')

      setAnnouncements(data.announcements || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnnouncements()
  }, [])

  // ================================
  // FORM HANDLING
  // ================================

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const resetForm = () => {
    setFormData(emptyAnnouncement)
    setEditingId(null)
    setShowForm(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const payload = {
        ...formData,
        publishDate: formData.publishDate
          ? new Date(formData.publishDate).toISOString()
          : null,
        expiryDate: formData.expiryDate
          ? new Date(formData.expiryDate).toISOString()
          : null
      }

      const data = await request(
        editingId ? `/${editingId}` : '',
        {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload)
        }
      )

      setSuccess(
        data.message ||
        (editingId
          ? 'Announcement updated successfully.'
          : 'Announcement created successfully.')
      )

      resetForm()
      await loadAnnouncements()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ================================
  // EDIT ANNOUNCEMENT
  // ================================

  const editAnnouncement = (announcement) => {
    const toLocalDateTime = (value) => {
      if (!value) return ''

      const date = new Date(value)
      const timezoneOffset = date.getTimezoneOffset() * 60000

      return new Date(date.getTime() - timezoneOffset)
        .toISOString()
        .slice(0, 16)
    }

    setFormData({
      title: announcement.title || '',
      content: announcement.content || '',
      category: announcement.category || 'General',
      audience: announcement.audience || 'Everyone',
      status: announcement.status || 'Draft',
      publishDate: toLocalDateTime(announcement.publishDate),
      expiryDate: toLocalDateTime(announcement.expiryDate)
    })

    setEditingId(announcement._id)
    setShowForm(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // ================================
  // QUICK PUBLISH / UNPUBLISH
  // ================================

  const togglePublish = async (announcement) => {
    const newStatus =
      announcement.status === 'Published'
        ? 'Draft'
        : 'Published'

    const confirmed = window.confirm(
      newStatus === 'Published'
        ? `Publish "${announcement.title}"?`
        : `Move "${announcement.title}" back to drafts?`
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const data = await request(`/${announcement._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus
        })
      })

      setSuccess(data.message || `Announcement ${newStatus.toLowerCase()} successfully.`)

      await loadAnnouncements()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ================================
  // DELETE ANNOUNCEMENT
  // ================================

  const deleteAnnouncement = async (id, title) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${title}"? This action cannot be undone.`
      )
    ) {
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const data = await request(`/${id}`, {
        method: 'DELETE'
      })

      setSuccess(data.message || 'Announcement deleted successfully.')

      if (editingId === id) {
        resetForm()
      }

      await loadAnnouncements()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ================================
  // HELPERS
  // ================================

  const formatDate = (value) => {
    if (!value) return '—'

    return new Date(value).toLocaleString('en-ZA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const statusStyle = (status) => {
    const styles = {
      Draft: 'bg-gray-100 text-gray-700',
      Published: 'bg-green-100 text-green-800'
    }

    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const categoryStyle = (category) => {
    const styles = {
      General: 'bg-blue-100 text-blue-800',
      Academic: 'bg-purple-100 text-purple-800',
      Events: 'bg-orange-100 text-orange-800',
      Urgent: 'bg-red-100 text-red-800'
    }

    return styles[category] || 'bg-gray-100 text-gray-700'
  }

  const publishedCount = announcements.filter(
    item => item.status === 'Published'
  ).length

  const draftCount = announcements.filter(
    item => item.status === 'Draft'
  ).length

  const expiredCount = announcements.filter(
    item =>
      item.expiryDate &&
      new Date(item.expiryDate) < new Date()
  ).length

  // ================================
  // LOADING
  // ================================

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600">
        Loading announcements...
      </div>
    )
  }

  // ================================
  // PAGE
  // ================================

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
              Announcement Management
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              Create, manage and publish school announcements.
            </p>
          </div>

          <a
            href="/admin/dashboard"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to Dashboard
          </a>
        </div>

        {/* MESSAGES */}

        {error && (
          <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* SUMMARY CARDS */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Announcements
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {announcements.length}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Published
            </p>

            <p className="mt-2 text-3xl font-bold text-green-700">
              {publishedCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Drafts
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-700">
              {draftCount}
            </p>
          </div>

        </div>

        {expiredCount > 0 && (
          <div className="mb-6 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
            {expiredCount} announcement(s) have passed their expiry date.
            They are no longer shown on the public announcements endpoint.
          </div>
        )}

        {/* CREATE BUTTON */}

        <div className="mb-6 flex justify-end">
          <button
            onClick={() => {
              if (showForm) {
                resetForm()
              } else {
                setFormData(emptyAnnouncement)
                setEditingId(null)
                setShowForm(true)
              }
            }}
            className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
          >
            {showForm ? 'Close Form' : '+ Create Announcement'}
          </button>
        </div>

        {/* ANNOUNCEMENT FORM */}

        {showForm && (
          <section className="mb-8 rounded-xl bg-white p-5 shadow-sm">

            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Announcement' : 'Create New Announcement'}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Complete the details below before saving or publishing.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 gap-5 md:grid-cols-2"
            >

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Announcement Title *
                </label>

                <input
                  required
                  name="title"
                  maxLength={150}
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter announcement title"
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Announcement Content *
                </label>

                <textarea
                  required
                  name="content"
                  maxLength={10000}
                  rows="6"
                  value={formData.content}
                  onChange={handleChange}
                  placeholder="Write the full announcement here..."
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-right text-xs text-gray-500">
                  {formData.content.length}/10000 characters
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  {['General', 'Academic', 'Events', 'Urgent'].map(value => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Audience
                </label>

                <select
                  name="audience"
                  value={formData.audience}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  {['Everyone', 'Teachers', 'Parents'].map(value => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Publish Date
                </label>

                <input
                  type="datetime-local"
                  name="publishDate"
                  value={formData.publishDate}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Expiry Date (Optional)
                </label>

                <input
                  type="datetime-local"
                  name="expiryDate"
                  value={formData.expiryDate}
                  onChange={handleChange}
                  min={formData.publishDate}
                  className="w-full rounded-lg border border-gray-300 p-3"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Leave blank if the announcement should not expire.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Publication Status
                </label>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  <option value="Draft">Save as Draft</option>
                  <option value="Published">Publish</option>
                </select>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Announcement'
                      : 'Save Announcement'}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>

            </form>
          </section>
        )}

        {/* ANNOUNCEMENT LIST */}

        <section className="rounded-xl bg-white p-5 shadow-sm">

          <div className="mb-5">
            <h2 className="text-lg font-bold text-gray-900">
              All Announcements
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              View and manage announcements created by management.
            </p>
          </div>

          {announcements.length === 0 ? (
            <div className="rounded-lg bg-gray-50 p-8 text-center">
              <h3 className="font-semibold text-gray-800">
                No announcements yet
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Create your first announcement to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              {announcements.map(announcement => (
                <article
                  key={announcement._id}
                  className="rounded-xl border border-gray-200 p-5"
                >

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                    <div className="min-w-0 flex-1">

                      <div className="mb-3 flex flex-wrap gap-2">

                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(announcement.status)}`}>
                          {announcement.status}
                        </span>

                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${categoryStyle(announcement.category)}`}>
                          {announcement.category}
                        </span>

                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                          {announcement.audience}
                        </span>

                      </div>

                      <h3 className="text-lg font-bold text-gray-900">
                        {announcement.title}
                      </h3>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
                        {announcement.content}
                      </p>

                      <div className="mt-4 grid gap-2 text-xs text-gray-500 sm:grid-cols-2">
                        <p>
                          Publish date: {formatDate(announcement.publishDate)}
                        </p>

                        <p>
                          Expiry date: {formatDate(announcement.expiryDate)}
                        </p>
                      </div>

                      {announcement.createdBy && (
                        <p className="mt-2 text-xs text-gray-500">
                          Created by: {announcement.createdBy.name || announcement.createdBy.email || 'Management'}
                        </p>
                      )}

                    </div>

                   
<div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
  <button
    onClick={() => editAnnouncement(announcement)}
    disabled={saving}
    className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
  >
    <span>✏️</span>
    Edit Announcement
  </button>

  <button
    onClick={() => togglePublish(announcement)}
    disabled={saving}
    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
      announcement.status === 'Published'
        ? 'border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
        : 'border border-green-700 bg-green-700 text-white hover:bg-green-800'
    }`}
  >
    <span>
      {announcement.status === 'Published' ? '⏸️' : '🚀'}
    </span>
    {announcement.status === 'Published' ? 'Unpublish' : 'Publish'}
  </button>

  <button
    onClick={() =>
      deleteAnnouncement(announcement._id, announcement.title)
    }
    disabled={saving}
    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 shadow-sm transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
  >
    <span>🗑️</span>
    Delete Announcement
  </button>
</div>


                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

      </div>
    </div>
  )
}

export default AnnouncementManagement
