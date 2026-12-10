import { useState } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import { Icon } from '../../components/Icons'

const INK = '#1B1340'
const KEY = 'edusync_lectures'

const PLATFORMS = {
  zoom: { tag: 'ZM', name: 'Zoom', color: '#2D8CFF', bg: '#BBD9FF' },
  meet: { tag: 'GM', name: 'Google Meet', color: '#27D3C3', bg: '#A8F0E8' },
  teams: { tag: 'MT', name: 'Teams', color: '#6C4DFF', bg: '#D4CCFF' },
}

const DEMO = [
  { id: 1, title: 'Data Structures: Trees', subject: 'DSA', date: '2026-12-10', time: '10:00', platform: 'meet', link: 'https://meet.google.com' },
  { id: 2, title: 'DBMS Revision Class', subject: 'DBMS', date: '2026-12-11', time: '14:30', platform: 'zoom', link: 'https://zoom.us' },
  { id: 3, title: 'Exam Doubt Session', subject: 'OS', date: '2026-12-12', time: '16:00', platform: 'teams', link: 'https://teams.microsoft.com' },
]

const load = () => {
  try {
    const s = localStorage.getItem(KEY)
    return s ? JSON.parse(s) : DEMO
  } catch { return DEMO }
}

const input = {
  padding: '12px 14px', borderRadius: 16, border: '2.5px solid ' + INK,
  fontFamily: 'inherit', fontSize: '0.9rem', background: 'white', color: INK,
  boxSizing: 'border-box', width: '100%',
}

export default function OnlineLectures({ role = 'student' }) {
  const [list, setList] = useState(load)
  const [f, setF] = useState({ title: '', subject: '', date: '', time: '', platform: 'meet', link: '' })
  const today = new Date().toLocaleDateString('en-CA')

  const save = (next) => {
    setList(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  const add = () => {
    if (!f.title || !f.date || !f.time || !f.link) return
    const link = f.link.startsWith('http') ? f.link : 'https://' + f.link
    save([...list, { ...f, link, id: Date.now() }])
    setF({ title: '', subject: '', date: '', time: '', platform: 'meet', link: '' })
  }

  const remove = (id) => save(list.filter((l) => l.id !== id))
  const sorted = [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  return (
    <DashboardLayout role={role}>
      <div className="card-still pop" data-buddy="Live classes live here. Teacher adds a link, student taps Join." style={{ background: '#6C4DFF', borderRadius: 32, padding: '26px 32px', color: '#FFF9EE', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, position: 'relative', overflow: 'hidden', marginBottom: 24 }}>
        <span className="float-b" style={{ position: 'absolute', right: 120, top: -24, width: 80, height: 80, borderRadius: '50%', background: '#FFC83D', border: '2.5px solid ' + INK }} />
        <div style={{ position: 'relative' }}>
          <h1 style={{ color: '#FFF9EE', fontSize: '2.2rem', margin: 0 }}>Online Lectures</h1>
          <p style={{ margin: '6px 0 0', fontWeight: 500, opacity: 0.9 }}>
            {role === 'teacher' ? 'Schedule a class. Students see it and tap Join.' : 'Your live classes. Tap Join at class time.'}
          </p>
        </div>
        <span className="float-a" style={{ position: 'relative', width: 74, height: 74, borderRadius: 24, background: '#C6F432', color: INK, border: '2.5px solid ' + INK, boxShadow: '4px 4px 0 ' + INK, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 20 }}>
          <Icon.video width={38} height={38} />
        </span>
      </div>

      {role === 'teacher' && (
        <div className="card-still pop" style={{ background: '#FFE08A', borderRadius: 28, padding: 22, marginBottom: 28 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.2rem' }}>Schedule a class</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <input style={input} placeholder="Class title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <input style={input} placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
            <input style={input} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            <input style={input} type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
            <select style={input} value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })}>
              {Object.entries(PLATFORMS).map(([k, p]) => <option key={k} value={k}>{p.name}</option>)}
            </select>
            <input style={input} placeholder="Meeting link" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
          </div>
          <button onClick={add} style={{ marginTop: 16, padding: '12px 30px', borderRadius: 999, background: '#111', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
            Schedule
          </button>
        </div>
      )}

      {sorted.length === 0 && (
        <div className="card-still pop" style={{ background: 'white', borderRadius: 28, padding: 32, textAlign: 'center', fontWeight: 600 }}>
          No classes yet. {role === 'teacher' ? 'Schedule one above.' : 'Check back soon.'}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
        {sorted.map((l, i) => {
          const p = PLATFORMS[l.platform] || PLATFORMS.meet
          const d = new Date(l.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
          return (
            <div key={l.id} className="card pop" data-buddy={l.title + ' on ' + p.name + ' at ' + l.time + '. Tap Join a few minutes early.'}
              style={{ animationDelay: i * 80 + 'ms', background: p.bg, borderRadius: 28, padding: 20, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', right: -30, bottom: -30, width: 110, height: 110, borderRadius: '50%', background: 'rgba(255,255,255,0.5)' }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="wiggle" style={{ width: 42, height: 42, borderRadius: 14, background: p.color, color: INK, border: '2px solid ' + INK, fontWeight: 800, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{p.tag}</span>
                  <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>{p.name}{l.subject ? ' · ' + l.subject : ''}</span>
                </div>
                {l.date === today && (
                  <span style={{ background: '#FFC83D', border: '2px solid ' + INK, borderRadius: 999, padding: '2px 10px', fontSize: '0.65rem', fontWeight: 800 }}>TODAY</span>
                )}
              </div>
              <h3 style={{ margin: '14px 0 8px', position: 'relative' }}>{l.title}</h3>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.85rem', fontWeight: 600, position: 'relative' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Icon.calendar width={16} height={16} /> {d}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Icon.clock width={16} height={16} /> {l.time}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16, position: 'relative' }}>
                <a href={l.link} target="_blank" rel="noreferrer" style={{ padding: '10px 26px', borderRadius: 999, background: '#111', color: 'white', fontWeight: 700, textDecoration: 'none', fontSize: '0.85rem', border: '2.5px solid ' + INK, boxShadow: '3px 3px 0 ' + INK }}>
                  Join
                </a>
                {role === 'teacher' && (
                  <button onClick={() => remove(l.id)} style={{ padding: '10px 20px', borderRadius: 999, background: 'white', color: INK, fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <p style={{ color: 'rgba(27,19,64,0.6)', fontSize: '0.75rem', margin: '24px 0 40px' }}>
        Demo: lectures save in this browser only. Real version: backend table, so teacher and student share one list.
      </p>
    </DashboardLayout>
  )
}