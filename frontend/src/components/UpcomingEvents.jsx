import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { fmtDay } from '../utils/dates'

const COLORS = ['#9b8ec4', '#ff8c69', '#4cc9a0', '#ff6b6b']
const ICONS = ['\u{1F4BB}', '\u{1F3A4}', '\u{1F3C6}', '\u{1F389}']

export default function UpcomingEvents() {
  const nav = useNavigate()
  const [events, setEvents] = useState([])
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/events')
      .then((r) => setEvents(Array.isArray(r.data) ? r.data.slice(0, 3) : []))
      .catch(() => setErr('Cannot load events.'))
  }, [])

  const toggle = async (ev) => {
    try {
      const res = ev.i_reserved ? await api.delete(`/events/${ev.id}/rsvp`) : await api.post(`/events/${ev.id}/rsvp`)
      setEvents((list) => list.map((x) => (x.id === ev.id ? res.data : x)))
      setErr('')
    } catch (e) {
      setErr(e.response?.data?.detail || 'Could not update seat.')
    }
  }

  return (
    <div style={{
      position: 'relative', zIndex: 1,
      background: 'rgba(255,255,255,0.9)', borderRadius: '24px', padding: '1.5rem',
      marginBottom: '2rem', boxShadow: '0 4px 14px rgba(176,196,222,0.25)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ flex: 1, margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#1a1a2e' }}>{'\u{1F389}'} Upcoming Events</h2>
        <span onClick={() => nav('/student/events')} style={{ color: '#ff8c69', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}>See all</span>
      </div>
      {err && <p style={{ color: '#ff6b6b', fontWeight: 700, fontSize: '0.85rem' }}>{err}</p>}
      {!err && events.length === 0 && <p style={{ color: '#8898aa', fontSize: '0.9rem' }}>No events yet.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        {events.map((ev, i) => {
          const color = COLORS[i % COLORS.length]
          const going = ev.i_reserved
          const full = ev.seats_left <= 0 && !going
          return (
            <div key={ev.id} style={{ padding: '1rem', borderRadius: '18px', background: `${color}15`, border: `1px solid ${color}40` }}>
              <div style={{ fontSize: '2rem' }}>{ICONS[i % ICONS.length]}</div>
              <p style={{ margin: '0.4rem 0 0', fontWeight: 800, color: '#1a1a2e', fontSize: '0.95rem' }}>{ev.title}</p>
              <p style={{ margin: '0.2rem 0 0.2rem', color: '#8898aa', fontSize: '0.78rem' }}>{fmtDay(ev.event_date)} {'\u00B7'} {ev.location}</p>
              <p style={{ margin: '0 0 0.7rem', color: '#8898aa', fontSize: '0.75rem' }}>{ev.seats_left} seats left</p>
              <button disabled={full} onClick={() => toggle(ev)} style={{
                padding: '0.45rem 1rem', borderRadius: '10px', cursor: full ? 'default' : 'pointer', fontWeight: 800, fontSize: '0.8rem',
                border: going ? '1px solid #4cc9a0' : 'none',
                background: going ? 'rgba(76,201,160,0.12)' : color,
                color: going ? '#4cc9a0' : 'white', opacity: full ? 0.5 : 1,
              }}>{full ? 'Full' : going ? '\u2713 Going' : 'RSVP'}</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
