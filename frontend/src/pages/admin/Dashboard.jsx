import { Link } from 'react-router-dom'
import api from '../../services/api'
import CampusUpdates from '../../components/CampusUpdates'
import UpcomingEvents from '../../components/UpcomingEvents'
import { Page, Notice, useLoad, card, C, money } from '../../components/admin/ui'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function AdminDashboard() {
  const name = (localStorage.getItem('full_name') || 'Admin').split(' ')[0]
  const stats = useLoad(() => api.get('/admin/stats'))
  const week = useLoad(() => api.get('/admin/reports/weekly', { params: { days: 7 } }))
  const s = stats.data
  const w = week.data

  const tiles = s ? [
    ['Students', s.students, '/admin/students', C.lav],
    ['Teachers', s.teachers, '/admin/teachers', C.yellow],
    ['Departments', s.departments, '/admin/departments', C.teal],
    ['Fees pending', money(s.fees.outstanding), '/admin/fees', C.pink],
    ['Teachers present today', `${s.teacher_attendance_today.present} / ${s.teachers}`, '/admin/teacher-attendance', C.lime],
    ['Open complaints', s.open_complaints, '/admin/complaints', C.pink],
    ['Pending office tasks', s.pending_tasks, '/admin/office', C.yellow],
    ['Accounts turned off', s.inactive_users, '/admin/students', C.lav],
  ] : []

  return (
    <Page title={`${greeting()}, ${name}`} sub={new Date().toLocaleDateString('en-IN',
      { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}>
      <Notice>{stats.error || week.error}</Notice>
      {stats.loading && <p style={{ color: C.ink, fontWeight: 600 }}>Loading numbers...</p>}
      {!stats.loading && !s && !stats.error && <Notice>Stats came back empty. Press F12, open Console and Network, then tell Claude what you see.</Notice>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 16, marginBottom: 24 }}>
        {tiles.map(([label, value, to, color]) => (
          <Link key={label} to={to} style={{ textDecoration: 'none' }}>
            <div style={{ ...card, background: color }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: C.ink }}>{label}</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 800, color: C.ink, fontFamily: 'Fredoka, sans-serif' }}>{value}</div>
            </div>
          </Link>
        ))}
      </div>

      <h2 style={{ margin: '30px 0 14px', fontSize: '1.45rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif', color: C.ink }}>Campus Updates</h2>
      <CampusUpdates />

      <h2 style={{ margin: '30px 0 14px', fontSize: '1.45rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif', color: C.ink }}>Upcoming Events</h2>
      <UpcomingEvents admin />

      {w && (
               <div style={{ ...card, marginTop: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/admin/reports" style={{ fontWeight: 700, color: C.purple }}>Full report</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12, marginTop: 14 }}>
            {[
              ['New students', w.new_students], ['New teachers', w.new_teachers],
              ['Fees collected', money(w.fees_collected)], ['Teacher absences', w.teacher_absent],
              ['Complaints opened', w.complaints_opened], ['Complaints resolved', w.complaints_resolved],
              ['Tasks done', w.tasks_done],
            ].map(([k, v]) => (
              <div key={k} style={{ background: C.cream, border: `2px solid ${C.ink}`, borderRadius: 12, padding: '10px 12px' }}>
                <div style={{ fontSize: '0.75rem', color: '#5b5680', fontWeight: 600 }}>{k}</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: C.ink }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <p style={{ marginTop: 20, color: '#5b5680' }}>Use the + button at the bottom right to add things fast.</p>
    </Page>
  )
}
