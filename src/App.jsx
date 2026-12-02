
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Home from './pages/public/Home'
import About from './pages/public/About'
import Gallery from './pages/public/Gallery'
import Contact from './pages/public/Contact'
import PartnerWithUs from './pages/public/PartnerWithUs'
import SchoolCalendar from './pages/public/SchoolCalendar'
import SchoolFees from './pages/public/SchoolFees'

import Apply from './pages/admissions/Apply'
import TrackApplication from './pages/admissions/TrackApplication'

import StaffLogin from './pages/staff/StaffLogin'
import AdminDashboard from './pages/staff/AdminDashboard'
import TeacherDashboard from './pages/staff/TeacherDashboard'
import StaffManagement from './pages/staff/StaffManagement'
import AdmissionsManagement from './pages/staff/AdmissionsManagement'
import ApplicationDetails from './pages/staff/ApplicationDetails'
import AdmissionsReports from './pages/staff/AdmissionsReports'
import SponsorManagement from './pages/staff/SponsorManagement'
import AnnouncementManagement from './pages/staff/AnnouncementManagement'
import SchoolDocumentManagement from './pages/staff/SchoolDocumentManagement'
import GalleryManagement from './pages/staff/GalleryManagement'

import SchoolManagement from './pages/admin/SchoolManagement'
import LearnerManagement from './pages/admin/LearnerManagement'
import TeacherAssignments from './pages/admin/TeacherAssignments'
import AssessmentManagement from './pages/admin/AssessmentManagement'
import MarksCapture from './pages/admin/MarksCapture'
import TeacherAbsenceReports from './pages/admin/TeacherAbsenceReports'

import PublicLayout from './layouts/PublicLayout'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/partner-with-us" element={<PartnerWithUs />} />

          {/* School Information */}
          <Route path="/school-calendar" element={<SchoolCalendar />} />
          <Route path="/school-fees" element={<SchoolFees />} />

          {/* Admissions */}
          <Route path="/apply" element={<Apply />} />
          <Route path="/track-application" element={<TrackApplication />} />
        </Route>

        {/* Staff Portal */}
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/admissions" element={<AdmissionsManagement />} />
        <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
        <Route path="/admin/staff" element={<StaffManagement />} />

        <Route
          path="/admin/admissions/:id"
          element={<ApplicationDetails />}
        />

        <Route
          path="/admin/admissions/reports"
          element={<AdmissionsReports />}
        />

        <Route path="/admin/sponsors" element={<SponsorManagement />} />

        <Route
          path="/admin/announcements"
          element={<AnnouncementManagement />}
        />

        <Route
          path="/admin/school-documents"
          element={<SchoolDocumentManagement />}
        />

        {/* Gallery Management */}
        <Route
          path="/admin/gallery"
          element={<GalleryManagement />}
        />

        {/* School Management */}
        <Route
          path="/admin/school-management"
          element={<SchoolManagement />}
        />

        <Route
          path="/admin/school-management/learners"
          element={<LearnerManagement />}
        />

        <Route
          path="/admin/school-management/teacher-assignments"
          element={<TeacherAssignments />}
        />

        <Route
          path="/admin/school-management/assessments"
          element={<AssessmentManagement />}
        />

        {/* Marks Capture */}
        <Route
          path="/admin/school-management/marks-capture/:assessmentId"
          element={<MarksCapture />}
        />

        {/* Teacher Absence Reports */}
        <Route
          path="/admin/school-management/absence-reports"
          element={<TeacherAbsenceReports />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
