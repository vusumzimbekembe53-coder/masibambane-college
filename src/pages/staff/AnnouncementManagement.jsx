
import { useEffect, useState } from 'react'
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Send,
  PauseCircle,
  CalendarDays,
  Users,
  FileText,
  Clock,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  X,
  ChevronDown,
  Eye,
  Edit3
} from 'lucide-react'

import DOMPurify from 'dompurify'
import Editor, {
  Toolbar,
  BtnBold,
  BtnItalic,
  createButton
} from 'react-simple-wysiwyg'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// Custom formatting buttons
const BtnUnderline = createButton('Underline', 'U', 'underline')
const BtnBullets = createButton('Bulleted list', '• List', 'insertUnorderedList')
const BtnNumbers = createButton('Numbered list', '1. List', 'insertOrderedList')

const BtnHeading2 = createButton('Heading 2', 'H2', 'formatBlock', 'h2')
const BtnHeading3 = createButton('Heading 3', 'H3', 'formatBlock', 'h3')
const BtnParagraph = createButton('Normal paragraph', 'P', 'formatBlock', 'p')

const BtnAlignLeft = createButton('Align left', '⇤', 'justifyLeft')
const BtnAlignCenter = createButton('Align center', '≡', 'justifyCenter')
const BtnAlignRight = createButton('Align right', '⇥', 'justifyRight')
const BtnJustify = createButton('Justify text', '☰', 'justifyFull')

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
  const [showPreview, setShowPreview] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // API REQUEST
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

  // LOAD ANNOUNCEMENTS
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

  // FORM HANDLING
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const handleEditorChange = (event) => {
    setFormData(previous => ({
      ...previous,
      content: event.target.value
    }))
  }

  const resetForm = () => {
    setFormData(emptyAnnouncement)
    setEditingId(null)
    setShowForm(false)
    setShowPreview(false)
  }

  // SUBMIT ANNOUNCEMENT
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

  // EDIT ANNOUNCEMENT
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
    setShowPreview(false)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // QUICK PUBLISH / UNPUBLISH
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

      setSuccess(
        data.message ||
        `Announcement ${newStatus.toLowerCase()} successfully.`
      )

      await loadAnnouncements()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // DELETE ANNOUNCEMENT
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

  // HELPERS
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
    return status === 'Published'
      ? 'bg-green-50 text-green-700 border-green-200'
      : 'bg-gray-100 text-gray-700 border-gray-200'
  }

  const categoryStyle = (category) => {
    const styles = {
      General: 'bg-blue-50 text-blue-700 border-blue-100',
      Academic: 'bg-purple-50 text-purple-700 border-purple-100',
      Events: 'bg-orange-50 text-orange-700 border-orange-100',
      Urgent: 'bg-red-50 text-red-700 border-red-100'
    }

    return styles[category] || 'bg-gray-100 text-gray-700 border-gray-200'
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

  const safeContent = (content) => ({
    __html: DOMPurify.sanitize(content || '')
  })

  // LOADING
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-[#D4A017] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#1B2A4A] font-semibold">
            Loading announcements...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8]">

      <style>{`
        .rsw-editor {
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          overflow: hidden;
          background: #ffffff;
        }

        .rsw-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 3px;
          padding: 9px;
          background: #f9fafb;
          border-bottom: 1px solid #e5e7eb;
        }

        .rsw-ce {
          min-height: 230px;
          padding: 16px;
          outline: none;
          color: #374151;
          font-size: 14px;
          line-height: 1.8;
        }

        .rsw-ce ul,
        .announcement-rich-content ul {
          list-style: disc;
          padding-left: 2em;
          margin: 10px 0;
        }

        .rsw-ce ol,
        .announcement-rich-content ol {
          list-style: decimal;
          padding-left: 2em;
          margin: 10px 0;
        }

        .rsw-ce h2,
        .announcement-rich-content h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin: 12px 0;
        }

        .rsw-ce h3,
        .announcement-rich-content h3 {
          font-size: 1.25rem;
          font-weight: 700;
          margin: 10px 0;
        }

        .rsw-ce p,
        .announcement-rich-content p {
          margin: 8px 0;
        }

        .announcement-rich-content {
          overflow-wrap: anywhere;
          line-height: 1.8;
        }

        .announcement-rich-content a {
          color: #1B2A4A;
          text-decoration: underline;
        }
      `}</style>

      {/* PAGE HEADER */}
      <div className="bg-[#1B2A4A] text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">

          <a
            href="/admin/dashboard"
            className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-[#D4A017] transition mb-7"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </a>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

            <div className="flex items-center gap-4">
              <div className="bg-[#D4A017] p-3 rounded-xl">
                <Megaphone size={30} className="text-[#1B2A4A]" />
              </div>

              <div>
                <p className="text-[#D4A017] text-xs font-bold uppercase tracking-[0.2em] mb-1">
                  Masibambane College
                </p>

                <h1 className="text-2xl md:text-3xl font-bold">
                  Announcement Management
                </h1>

                <p className="text-gray-300 text-sm mt-1">
                  Manage school news, notices and important updates.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (showForm) {
                  resetForm()
                } else {
                  setFormData(emptyAnnouncement)
                  setEditingId(null)
                  setShowPreview(false)
                  setShowForm(true)
                }
              }}
              className="inline-flex items-center justify-center gap-2 bg-[#D4A017] text-[#1B2A4A] px-5 py-3 rounded-lg font-bold text-sm hover:bg-yellow-500 transition shadow-sm"
            >
              {showForm ? <X size={18} /> : <Plus size={19} />}
              {showForm ? 'Close Form' : 'Create Announcement'}
            </button>

          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8">

        {/* MESSAGES */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle size={20} className="shrink-0 mt-0.5" />
            <p>{success}</p>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Total Announcements
                </p>
                <p className="text-3xl font-bold text-[#1B2A4A] mt-2">
                  {announcements.length}
                </p>
              </div>

              <div className="bg-[#1B2A4A]/10 p-3 rounded-xl">
                <FileText className="text-[#1B2A4A]" size={25} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Published
                </p>
                <p className="text-3xl font-bold text-green-700 mt-2">
                  {publishedCount}
                </p>
              </div>

              <div className="bg-green-50 p-3 rounded-xl">
                <Send className="text-green-700" size={25} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Drafts
                </p>
                <p className="text-3xl font-bold text-gray-700 mt-2">
                  {draftCount}
                </p>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <PauseCircle className="text-gray-600" size={25} />
              </div>
            </div>
          </div>

        </div>

        {/* EXPIRED NOTICE */}
        {expiredCount > 0 && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
            <Clock size={20} className="shrink-0 mt-0.5" />
            <p>
              <strong>{expiredCount} announcement(s)</strong> have passed
              their expiry date. They are no longer shown on the public
              announcements endpoint.
            </p>
          </div>
        )}

        {/* ANNOUNCEMENT FORM */}
        {showForm && (
          <section className="mb-8 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

            <div className="bg-[#1B2A4A] px-6 py-5 flex items-center gap-3">
              <div className="bg-[#D4A017] p-2 rounded-lg">
                <Megaphone size={21} className="text-[#1B2A4A]" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-white">
                  {editingId ? 'Edit Announcement' : 'Create New Announcement'}
                </h2>

                <p className="text-xs text-gray-300 mt-1">
                  Complete the details below before saving or publishing.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 md:p-7 grid grid-cols-1 md:grid-cols-2 gap-5"
            >

              {/* TITLE */}
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Announcement Title *
                </label>

                <input
                  required
                  name="title"
                  maxLength={150}
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter announcement title"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:bg-white focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20"
                />
              </div>

              {/* RICH TEXT CONTENT */}
              <div className="md:col-span-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
                  <label className="block text-sm font-semibold text-[#1B2A4A]">
                    Announcement Content *
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowPreview(previous => !previous)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#1B2A4A]/20 px-4 py-2 text-sm font-semibold text-[#1B2A4A] hover:bg-[#1B2A4A]/5 transition"
                  >
                    {showPreview ? <Edit3 size={16} /> : <Eye size={16} />}
                    {showPreview ? 'Back to Editor' : 'Preview Announcement'}
                  </button>
                </div>

                {!showPreview ? (
                  <Editor
                    value={formData.content}
                    onChange={handleEditorChange}
                    containerProps={{
                      style: {
                        width: '100%'
                      }
                    }}
                  >
                    <Toolbar>
                      <BtnBold />
                      <BtnItalic />
                      <BtnUnderline />

                      <BtnParagraph />
                      <BtnHeading2 />
                      <BtnHeading3 />

                      <BtnBullets />
                      <BtnNumbers />

                      <BtnAlignLeft />
                      <BtnAlignCenter />
                      <BtnAlignRight />
                      <BtnJustify />
                    </Toolbar>
                  </Editor>
                ) : (
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 md:p-7 min-h-[230px]">
                    {formData.content ? (
                      <div
                        className="announcement-rich-content text-sm text-gray-700"
                        dangerouslySetInnerHTML={safeContent(formData.content)}
                      />
                    ) : (
                      <p className="text-sm text-gray-400">
                        Your announcement preview will appear here.
                      </p>
                    )}
                  </div>
                )}

                <p className="mt-2 text-xs text-gray-400 text-right">
                  {formData.content.length}/10000 characters, including formatting
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Use the toolbar to format your announcement. Always preview it before publishing.
                </p>
              </div>

              {/* CATEGORY */}
              <div>
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Category
                </label>

                <div className="relative">
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 pr-10 text-sm outline-none focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20"
                  >
                    {['General', 'Academic', 'Events', 'Urgent'].map(value => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>

                  <ChevronDown size={17} className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* AUDIENCE */}
              <div>
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Audience
                </label>

                <div className="relative">
                  <select
                    name="audience"
                    value={formData.audience}
                    onChange={handleChange}
                    className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 pr-10 text-sm outline-none focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20"
                  >
                    {['Everyone', 'Teachers', 'Parents'].map(value => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>

                  <ChevronDown size={17} className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* PUBLISH DATE */}
              <div>
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Publish Date
                </label>

                <input
                  type="datetime-local"
                  name="publishDate"
                  value={formData.publishDate}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20"
                />
              </div>

              {/* EXPIRY DATE */}
              <div>
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Expiry Date (Optional)
                </label>

                <input
                  type="datetime-local"
                  name="expiryDate"
                  value={formData.expiryDate}
                  onChange={handleChange}
                  min={formData.publishDate}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20"
                />

                <p className="mt-2 text-xs text-gray-500">
                  Leave blank if the announcement should not expire.
                </p>
              </div>

              {/* STATUS */}
              <div>
                <label className="block text-sm font-semibold text-[#1B2A4A] mb-2">
                  Publication Status
                </label>

                <div className="relative">
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 pr-10 text-sm outline-none focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20"
                  >
                    <option value="Draft">Save as Draft</option>
                    <option value="Published">Publish</option>
                  </select>

                  <ChevronDown size={17} className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* FORM BUTTONS */}
              <div className="md:col-span-2 flex flex-col sm:flex-row gap-3 pt-5 border-t border-gray-100">

                <button
                  type="submit"
                  disabled={saving || !formData.content.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B2A4A] px-7 py-3 text-sm font-bold text-white hover:bg-[#263d69] transition disabled:opacity-50"
                >
                  {editingId ? <CheckCircle size={18} /> : <Send size={18} />}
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
                  className="rounded-lg border border-gray-200 px-7 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>

              </div>

            </form>
          </section>
        )}

        {/* ANNOUNCEMENT LIST */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

          <div className="px-5 md:px-7 py-6 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

              <div>
                <h2 className="text-xl font-bold text-[#1B2A4A]">
                  All Announcements
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  View and manage announcements created by management.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 bg-[#D4A017]/10 text-[#1B2A4A] px-4 py-2 rounded-lg text-sm font-semibold w-fit">
                <Megaphone size={17} />
                {announcements.length} Total
              </div>

            </div>
          </div>

          {announcements.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#1B2A4A]/5 flex items-center justify-center">
                <Megaphone size={30} className="text-[#1B2A4A]" />
              </div>

              <h3 className="font-bold text-[#1B2A4A] text-lg">
                No announcements yet
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Create your first announcement to get started.
              </p>

              <button
                onClick={() => {
                  setFormData(emptyAnnouncement)
                  setEditingId(null)
                  setShowForm(true)
                  setShowPreview(false)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="mt-5 inline-flex items-center gap-2 bg-[#D4A017] text-[#1B2A4A] px-5 py-3 rounded-lg text-sm font-bold hover:bg-yellow-500 transition"
              >
                <Plus size={18} />
                Create Announcement
              </button>
            </div>
          ) : (
            <div className="p-5 md:p-7 space-y-5">

              {announcements.map(announcement => (
                <article
                  key={announcement._id}
                  className="rounded-xl border border-gray-200 overflow-hidden hover:border-[#D4A017]/60 hover:shadow-md transition"
                >

                  <div className="p-5 md:p-6">

                    {/* BADGES */}
                    <div className="flex flex-wrap items-center gap-2 mb-4">

                      <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusStyle(announcement.status)}`}>
                        {announcement.status}
                      </span>

                      <span className={`rounded-full border px-3 py-1 text-xs font-bold ${categoryStyle(announcement.category)}`}>
                        {announcement.category}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                        <Users size={13} />
                        {announcement.audience}
                      </span>

                    </div>

                    {/* TITLE AND FORMATTED CONTENT */}
                    <h3 className="text-lg md:text-xl font-bold text-[#1B2A4A]">
                      {announcement.title}
                    </h3>

                    <div
                      className="announcement-rich-content mt-3 text-sm text-gray-600"
                      dangerouslySetInnerHTML={safeContent(announcement.content)}
                    />

                    {/* DATES */}
                    <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3">

                      <div className="flex items-start gap-2 text-xs text-gray-500">
                        <CalendarDays size={16} className="text-[#D4A017] shrink-0" />
                        <div>
                          <span className="block font-semibold text-gray-600">
                            Publish Date
                          </span>
                          <span>{formatDate(announcement.publishDate)}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 text-xs text-gray-500">
                        <Clock size={16} className="text-[#D4A017] shrink-0" />
                        <div>
                          <span className="block font-semibold text-gray-600">
                            Expiry Date
                          </span>
                          <span>{formatDate(announcement.expiryDate)}</span>
                        </div>
                      </div>

                    </div>

                    {announcement.createdBy && (
                      <p className="mt-4 text-xs text-gray-400">
                        Created by: {announcement.createdBy.name || announcement.createdBy.email || 'Management'}
                      </p>
                    )}

                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-gray-50 border-t border-gray-100 p-4">

                    <button
                      onClick={() => editAnnouncement(announcement)}
                      disabled={saving}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#1B2A4A]/15 bg-white px-4 py-3 text-sm font-semibold text-[#1B2A4A] hover:bg-[#1B2A4A]/5 transition disabled:opacity-50"
                    >
                      <Pencil size={16} />
                      Edit Announcement
                    </button>

                    <button
                      onClick={() => togglePublish(announcement)}
                      disabled={saving}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                        announcement.status === 'Published'
                          ? 'border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                          : 'bg-[#1B2A4A] text-white hover:bg-[#263d69]'
                      }`}
                    >
                      {announcement.status === 'Published'
                        ? <PauseCircle size={17} />
                        : <Send size={17} />}

                      {announcement.status === 'Published'
                        ? 'Unpublish'
                        : 'Publish'}
                    </button>

                    <button
                      onClick={() =>
                        deleteAnnouncement(announcement._id, announcement.title)
                      }
                      disabled={saving}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 transition disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                      Delete Announcement
                    </button>

                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

        {/* FOOTER NOTE */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-400">
            Masibambane College · Care and Excellence
          </p>
        </div>

      </main>
    </div>
  )
}

export default AnnouncementManagement
