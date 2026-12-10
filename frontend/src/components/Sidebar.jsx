import { NavLink, useNavigate } from 'react-router-dom'

const COLORS = ['#FFC83D', '#27D3C3', '#FF9E9E', '#D4CCFF', '#C6F432']

const LINKS = {
  student: [
    ['DB', 'Dashboard', '/student/dashboard', 'Home base. Numbers for today live here.'],
    ['AT', 'Attendance', '/student/attendance', 'Attendance by subject. Most colleges want 75% to sit exams.'],
    ['FA', 'Face Attendance', '/student/face-attendance', 'Scan face, get marked present. Allow camera. Enroll face once first.'],
    ['ID', 'Digital ID', '/student/id', 'Your ID card. Tap it to flip. QR works at gate and library.'],
    ['OL', 'Online Lectures', '/student/online-lectures', 'Live classes on Zoom, Meet, Teams. Tap Join at class time.'],
    ['TT', 'Timetable', '/student/timetable', 'Your week of classes. Check before you leave home.'],
    ['AS', 'Assignments', '/student/assignments', 'Homework list. Do the near deadline first.'],
    ['SM', 'Study Material', '/student/materials', 'Notes and slides from teachers.'],
    ['RS', 'Result', '/student/result', 'See marks. Pass or KT.'],
    ['AI', 'AI Tutor', '/student/ai-tutor', 'Stuck? Ask AI Tutor to explain it simple.'],
    ['CM', 'Community', '/student/community', 'Posts, snaps and campus events.'],
    ['MS', 'Messages', '/student/messages', 'Chat with friends. Bad words get a red flag.'],
    ['CP', 'Complaints', '/student/complaints', 'Have a problem? Tell the office here.'],
  ],
  teacher: [
    ['DB', 'Dashboard', '/teacher/dashboard', 'Your day at a glance.'],
    ['AT', 'Attendance', '/teacher/attendance', 'Mark and check class attendance.'],
    ['OL', 'Online Lectures', '/teacher/online-lectures', 'Schedule a class. Paste Zoom or Meet link. Students see it.'],
    ['TT', 'Timetable', '/teacher/timetable', 'Your teaching schedule.'],
    ['AS', 'Assignments', '/teacher/assignments', 'Give and check homework.'],
    ['RS', 'Result', '/teacher/result', 'Enter marks, save draft, then Publish for students.'],
    ['AI', 'AI Assistant', '/teacher/ai-assistant', 'Let AI help with lesson plans.'],
    ['CM', 'Community', '/teacher/community', 'Campus posts and events.'],
    ['CP', 'Complaints', '/teacher/complaints', 'Have a problem? Tell the office here.'],
  ],
  admin: [
    ['DB', 'Dashboard', '/admin/dashboard', 'Whole campus at a glance.'],
    ['ST', 'Students', '/admin/students', 'Student records.'],
    ['TC', 'Teachers', '/admin/teachers', 'Teacher records.'],
    ['DP', 'Departments', '/admin/departments', 'Departments and heads.'],
    ['TT', 'Timetable', '/admin/timetable', 'Campus timetable.'],
    ['FE', 'Fees', '/admin/fees', 'Fee status and dues.'],
    ['RP', 'Reports', '/admin/reports', 'Reports for the office.'],
    ['TA', 'Teacher Attendance', '/admin/teacher-attendance', 'Admin tool: Teacher Attendance.'],
    ['O', 'Office', '/admin/office', 'Admin tool: Office.'],
    ['C', 'Complaints', '/admin/complaints', 'Admin tool: Complaints.'],
    ['AA', 'Ai Assistant', '/admin/ai-assistant', 'Admin tool: Ai Assistant.'],
    ['E', 'Events', '/admin/events', 'Admin tool: Events.'],
  ],
}

export default function Sidebar({ role = 'student', open = false, onClose = () => {} }) {
  const navigate = useNavigate()
  const items = LINKS[role] || LINKS.student

  const logout = () => {
    const keep = {}
    ;['faceId', 'edusync_id_photo', 'edusync_lectures'].forEach((k) => {
      const v = localStorage.getItem(k)
      if (v) keep[k] = v
    })
    localStorage.clear()
    Object.entries(keep).forEach(([k, v]) => localStorage.setItem(k, v))
    navigate('/login')
  }

  return (
    <aside
      className={'es-sidebar' + (open ? ' open' : '')}
      style={{
        position: 'fixed', top: 0, left: 0, bottom: 0, width: 240,
        background: 'white', boxSizing: 'border-box', display: 'flex', flexDirection: 'column',
        borderRight: '2.5px solid #1B1340', zIndex: 50,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '1.25rem 1.25rem 0.75rem' }}>
        <div className="float-a" style={{
          width: 42, height: 42, borderRadius: 14, background: '#6C4DFF', color: '#FFF9EE',
          fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '2.5px solid #1B1340', boxShadow: '3px 3px 0 #1B1340',
        }}>ES</div>
        <b style={{ fontFamily: 'Fredoka, sans-serif', fontSize: '1.4rem', color: '#1B1340' }}>EduSync</b>
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', padding: '0.5rem 0.9rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map(([tag, label, path, tip], i) => (
          <NavLink
            key={path}
            to={path}
            onClick={onClose}
            data-buddy={tip}
            className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            style={{ '--chip': COLORS[i % COLORS.length] }}
          >
            <span className="chip">{tag}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '0.9rem' }}>
        <button
          onClick={logout}
          data-buddy="Leave so soon? Your face ID and photo stay saved."
          style={{
            width: '100%', padding: 12, borderRadius: 999, background: '#111', color: 'white',
            border: '2.5px solid #1B1340', fontWeight: 700, cursor: 'pointer',
          }}
        >
          Log out
        </button>
      </div>
    </aside>
  )
}
