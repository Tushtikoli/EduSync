import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Buddy from './components/Buddy'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import StudentDashboard from './pages/student/Dashboard'
import StudentAttendance from './pages/student/Attendance'
import StudentTimetable from './pages/student/Timetable'
import StudentAssignments from './pages/student/Assignments'
import StudentResult from './pages/student/Result'
import StudyMaterial from './pages/student/StudyMaterial'
import AiTutor from './pages/student/AiTutor'
import Messages from './pages/student/Messages'
import Community from './pages/student/Community'
import DigitalId from './pages/student/DigitalId'
import FaceAttendance from './pages/student/FaceAttendance'
import StudentEvents from './pages/student/Events'
import TeacherDashboard from './pages/teacher/Dashboard'
import TeacherAttendance from './pages/teacher/Attendance'
import TeacherResult from './pages/teacher/Result'
import TeacherAiAssistant from './pages/teacher/AiAssistant'
import TeacherCommunity from './pages/teacher/Community'
import TeacherEvents from './pages/teacher/Events'
import TeacherTimetable from './pages/teacher/Timetable'
import TeacherAssignments from './pages/teacher/Assignments'
import AdminDashboard from './pages/admin/Dashboard'
import ComingSoon from './pages/shared/ComingSoon'
import OnlineLectures from './pages/shared/OnlineLectures'

const soon = (role, title, tag) => (
  <ComingSoon role={role} title={title} emoji={tag} />
)

export default function App() {
  return (
    <BrowserRouter>
      <Buddy />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* STUDENT */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/attendance" element={<StudentAttendance />} />
        <Route path="/student/face-attendance" element={<FaceAttendance />} />
        <Route path="/student/id" element={<DigitalId />} />
        <Route path="/student/timetable" element={<StudentTimetable />} />
        <Route path="/student/assignments" element={<StudentAssignments />} />
        <Route path="/student/result" element={<StudentResult />} />
        <Route path="/student/materials" element={<StudyMaterial />} />
        <Route path="/student/ai-tutor" element={<AiTutor />} />
        <Route path="/student/community" element={<Community />} />
        <Route path="/student/messages" element={<Messages />} />
        <Route path="/student/events" element={<StudentEvents />} />
        <Route path="/student/online-lectures" element={<OnlineLectures role="student" />} />

        {/* TEACHER */}
        <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
        <Route path="/teacher/attendance" element={<TeacherAttendance />} />
        <Route path="/teacher/result" element={<TeacherResult />} />
        <Route path="/teacher/events" element={<TeacherEvents />} />
        <Route path="/teacher/timetable" element={<TeacherTimetable />} />
        <Route path="/teacher/assignments" element={<TeacherAssignments />} />
        <Route path="/teacher/materials" element={soon('teacher', 'Study Material', 'SM')} />
        <Route path="/teacher/ai-assistant" element={<TeacherAiAssistant />} />
        <Route path="/teacher/community" element={<TeacherCommunity />} />
        <Route path="/teacher/online-lectures" element={<OnlineLectures role="teacher" />} />
        {/* ADMIN */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/students" element={soon('admin', 'Students', 'ST')} />
        <Route path="/admin/teachers" element={soon('admin', 'Teachers', 'TC')} />
        <Route path="/admin/departments" element={soon('admin', 'Departments', 'DP')} />
        <Route path="/admin/timetable" element={soon('admin', 'Timetable', 'TT')} />
        <Route path="/admin/fees" element={soon('admin', 'Fees', 'FE')} />
        <Route path="/admin/reports" element={soon('admin', 'Reports', 'RP')} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
