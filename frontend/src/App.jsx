import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import StudentDashboard from './pages/student/Dashboard'
import StudentAttendance from './pages/student/Attendance'
import StudentTimetable from './pages/student/Timetable'
import StudentAssignments from './pages/student/Assignments'
import StudyMaterial from './pages/student/StudyMaterial'
import AiTutor from './pages/student/AiTutor'
import Messages from './pages/student/Messages'
import TeacherDashboard from './pages/teacher/Dashboard'
import TeacherAttendance from './pages/teacher/Attendance'
import AdminDashboard from './pages/admin/Dashboard'
import ComingSoon from './pages/shared/ComingSoon'
import Community from './pages/student/Community'

const soon = (role, title, emoji) => (
  <ComingSoon role={role} title={title} emoji={emoji} />
)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* STUDENT */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/attendance" element={<StudentAttendance />} />
        <Route path="/student/timetable" element={<StudentTimetable />} />
        <Route path="/student/assignments" element={<StudentAssignments />} />
        <Route path="/student/materials" element={<StudyMaterial />} />
        <Route path="/student/ai-tutor" element={<AiTutor />} />
       <Route path="/student/community" element={<Community />} />
        <Route path="/student/messages" element={<Messages />} />

        {/* TEACHER */}
        <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
        <Route path="/teacher/attendance" element={<TeacherAttendance />} />
        <Route path="/teacher/timetable" element={soon('teacher', 'Timetable', '🗓️')} />
        <Route path="/teacher/assignments" element={soon('teacher', 'Assignments', '📝')} />
        <Route path="/teacher/materials" element={soon('teacher', 'Study Material', '📚')} />
        <Route path="/teacher/ai-assistant" element={soon('teacher', 'AI Assistant', '🤖')} />
        <Route path="/teacher/community" element={soon('teacher', 'Community', '👥')} />

        {/* ADMIN */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/students" element={soon('admin', 'Students', '🎓')} />
        <Route path="/admin/teachers" element={soon('admin', 'Teachers', '👩‍🏫')} />
        <Route path="/admin/departments" element={soon('admin', 'Departments', '🏛️')} />
        <Route path="/admin/timetable" element={soon('admin', 'Timetable', '🗓️')} />
        <Route path="/admin/fees" element={soon('admin', 'Fees', '💰')} />
        <Route path="/admin/reports" element={soon('admin', 'Reports', '📊')} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}