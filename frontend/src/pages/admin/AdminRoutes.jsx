import { Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from './Dashboard'
import Users from './Users'
import Departments from './Departments'
import Fees from './Fees'
import TeacherAttendance from './TeacherAttendance'
import Reports from './Reports'
import OfficeWork from './OfficeWork'
import Complaints from './Complaints'
import AiAssistant from './AiAssistant'
import AdminEvents from './Events'

export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="students" element={<Users key="student" role="student" />} />
      <Route path="teachers" element={<Users key="teacher" role="teacher" />} />
      <Route path="departments" element={<Departments />} />
      <Route path="fees" element={<Fees />} />
      <Route path="teacher-attendance" element={<TeacherAttendance />} />
      <Route path="reports" element={<Reports />} />
      <Route path="office" element={<OfficeWork />} />
      <Route path="complaints" element={<Complaints />} />
      <Route path="ai-assistant" element={<AiAssistant />} />
      <Route path="events" element={<AdminEvents />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}
