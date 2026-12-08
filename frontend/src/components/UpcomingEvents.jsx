import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EVENTS, getRsvps, saveRsvps } from '../data/events'

export default function UpcomingEvents() {
  const nav = useNavigate()
  const [rsvps, setRsvps] = useState(getRsvps)

  const toggle = (id) => {
    const next = rsvps.includes(id) ? rsvps.filter(x => x !== id) : [...rsvps, id]
    setRsvps(next)
    saveRsvps(next)
  }

  return (
    <div style={{ background: 'rgba(255,255,255,0.9)', borderRadius: '24px', padding: '1.5rem', marginTop: '1.5rem', boxShadow: '0 4px 14px rgba(176,196,222,0.25)' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ flex: 1, margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#1a1a2e' }}>🎉 Upcoming Events</h2>
        <span onClick={() => nav('/student/community')} style={{ color: '#ff8c69', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}>See all</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        {EVENTS.slice(0, 3).map(ev => {
          const going = rsvps.includes(ev.id)
          return (
            <div key={ev.id} style={{ padding: '1rem', borderRadius: '18px', background: `${ev.color}15`, border: `1px solid ${ev.color}40` }}>
              <div style={{ fontSize: '2rem' }}>{ev.icon}</div>
              <p style={{ margin: '0.4rem 0 0', fontWeight: 800, color: '#1a1a2e', fontSize: '0.95rem' }}>{ev.title}</p>
              <p style={{ margin: '0.2rem 0 0.7rem', color: '#8898aa', fontSize: '0.78rem' }}>{ev.date} · {ev.place}</p>
              <button onClick={() => toggle(ev.id)} style={{
                padding: '0.45rem 1rem', borderRadius: '10px', cursor: 'pointer', fontWeight: 800, fontSize: '0.8rem',
                border: going ? '1px solid #4cc9a0' : 'none',
                background: going ? 'rgba(76,201,160,0.12)' : ev.color,
                color: going ? '#4cc9a0' : 'white',
              }}>{going ? '✓ Going' : 'RSVP'}</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}