import { useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../layouts/DashboardLayout'
import UpcomingEvents from '../../components/UpcomingEvents'
import CampusUpdates from '../../components/CampusUpdates'

// Sunny Arcade tokens. If your design-system.css has exact values, swap them here.
const C = {
  ink: '#1a1a2e', cream: '#fff8ea', white: '#ffffff',
  violet: '#6c4dff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6',
}
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({
  background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px',
  boxShadow: `4px 4px 0 ${C.ink}`,
})

// Demo data. Later this comes from the backend.
const STATS = [
  { label: 'Classes today', value: 4, bg: C.violet, fg: C.white },
  { label: 'Students', value: 126, bg: C.lime, fg: C.ink },
  { label: 'Marksheets pending', value: 3, bg: C.sun, fg: C.ink },
  { label: 'Flag alerts', value: 2, bg: C.coral, fg: C.ink },
]

const TODAY = [
  { time: '09:00', subject: 'Web Technology', group: 'TY BSc IT', room: 'Room 204' },
  { time: '11:00', subject: 'Database Management', group: 'SY BSc IT', room: 'Lab 2' },
  { time: '01:30', subject: 'Python Programming', group: 'FY BSc IT', room: 'Room 110' },
  { time: '03:30', subject: 'Software Engineering', group: 'TY BSc IT', room: 'Room 204' },
]

const QUICK = [
  { to: '/teacher/attendance', tag: 'AT', label: 'Mark attendance', bg: C.aqua },
  { to: '/teacher/online-lectures', tag: 'LC', label: 'Live classes', bg: C.violet },
  { to: '/teacher/assignments', tag: 'AS', label: 'Assignments', bg: C.sun },
  { to: '/teacher/result', tag: 'RS', label: 'Result', bg: C.lime },
  { to: '/teacher/events', tag: 'EV', label: 'Events', bg: C.coral },
]

const ALERTS = [
  { id: 1, student: 'Student A', course: 'TY BSc IT', note: 'Strike 2 of 3 in class chat', status: null },
  { id: 2, student: 'Student B', course: 'SY BCom', note: 'Strike 1 of 3 in class chat', status: null },
]

function getFirstName() {
  try {
    const u = JSON.parse(localStorage.getItem('user') || '{}')
    return (u.full_name || '').split(' ')[0] || 'Teacher'
  } catch {
    return 'Teacher'
  }
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function TeacherDashboard() {
  const [alerts, setAlerts] = useState(ALERTS)
  const [open, setOpen] = useState(null)

  const act = (id, status) => {
    // Later: api.post('/flags/action', { id, status })
    setAlerts(a => a.map(x => (x.id === id ? { ...x, status } : x)))
    setOpen(null)
  }

  const pill = (bg) => ({
    padding: '0.35rem 0.8rem', borderRadius: '999px', border: `2px solid ${C.ink}`,
    background: bg, color: C.ink, fontFamily: FONT, fontWeight: 600, fontSize: '0.8rem',
    cursor: 'pointer',
  })

  return (
    <DashboardLayout role="teacher">
      <style>{`
        .td-hover { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .td-hover:hover { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 ${C.ink} !important; }
        .td-hover:focus-visible, .td-pill:focus-visible { outline: 3px solid ${C.violet}; outline-offset: 3px; }
        @media (prefers-reduced-motion: reduce) { .td-hover { transition: none; } }
      `}</style>

      <div style={{ maxWidth: '1000px', margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>
          {greeting()}, {getFirstName()}
        </h1>
        <p style={{ marginTop: '0.4rem', marginBottom: '1.75rem', fontFamily: "'Poppins', sans-serif", opacity: 0.7 }}>
          You have {TODAY.length} classes today.
        </p>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          {STATS.map(s => (
            <div key={s.label} style={{ ...card(s.bg), padding: '1rem 1.25rem', color: s.fg }}>
              <p style={{ fontSize: '2.4rem', fontWeight: 700, lineHeight: 1 }}>{s.value}</p>
              <p style={{ fontFamily: "'Poppins', sans-serif", fontSize: '0.8rem', fontWeight: 500, marginTop: '0.3rem' }}>{s.label}</p>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
          {/* Today's classes */}
          <section style={{ ...card(C.white), padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.9rem' }}>Today's classes</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {TODAY.map(c => (
                <div key={c.time} style={{
                  display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '0.7rem 0.9rem',
                  border: `2px solid ${C.ink}`, borderRadius: '14px', background: C.cream,
                }}>
                  <span style={{ fontWeight: 700, minWidth: '3.2rem' }}>{c.time}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 600 }}>{c.subject}</p>
                    <p style={{ fontFamily: "'Poppins', sans-serif", fontSize: '0.75rem', opacity: 0.7 }}>{c.group}, {c.room}</p>
                  </div>
                  <Link to="/teacher/online-lectures" className="td-pill" style={{ ...pill(C.lime), textDecoration: 'none' }}>
                    Start
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Flag alerts */}
          <section style={{ ...card(C.white), padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.9rem' }}>Flag alerts</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {alerts.map(a => (
                <div key={a.id} style={{ padding: '0.7rem 0.9rem', border: `2px solid ${C.ink}`, borderRadius: '14px', background: C.cream }}>
                  <p style={{ fontWeight: 600 }}>{a.student} <span style={{ fontWeight: 400, opacity: 0.7 }}>({a.course})</span></p>
                  <p style={{ fontFamily: "'Poppins', sans-serif", fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.5rem' }}>{a.note}</p>
                  {a.status ? (
                    <span style={pill(C.aqua)}>{a.status}</span>
                  ) : open === a.id ? (
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button className="td-pill" style={pill(C.sun)} onClick={() => act(a.id, 'Warned')}>Warn</button>
                      <button className="td-pill" style={pill(C.coral)} onClick={() => act(a.id, 'Suspended')}>Suspend</button>
                      <button className="td-pill" style={pill(C.white)} onClick={() => act(a.id, 'Dismissed')}>Dismiss</button>
                    </div>
                  ) : (
                    <button className="td-pill" style={pill(C.coral)} onClick={() => setOpen(a.id)}>Take action</button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Updates */}
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.9rem' }}>Campus updates</h2>
        <CampusUpdates />

        {/* Events */}
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.9rem' }}>Upcoming events</h2>
        <div style={{ marginBottom: '1.75rem' }}><UpcomingEvents teacher /></div>

        {/* Quick links */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
          {QUICK.map(q => (
            <Link key={q.to} to={q.to} className="td-hover" style={{
              ...card(q.bg), padding: '1rem 1.25rem', textDecoration: 'none', color: q.bg === C.violet ? C.white : C.ink,
              display: 'flex', alignItems: 'center', gap: '0.8rem',
            }}>
              <span style={{
                width: '2.4rem', height: '2.4rem', borderRadius: '12px', border: `2px solid ${C.ink}`,
                background: C.white, color: C.ink, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.85rem',
              }}>{q.tag}</span>
              <span style={{ fontWeight: 600 }}>{q.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
