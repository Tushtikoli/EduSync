import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { fmtDay } from '../utils/dates'
import EventCover from './EventCover'

const INK = '#1B1340'
const BG = ['#D4CCFF', '#FFC2BC', '#A8F0E8']

// <UpcomingEvents />          student: real RSVP
// <UpcomingEvents teacher />  teacher: see all events, no RSVP
export default function UpcomingEvents({ teacher = false, admin = false }) {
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
    <div>
      {err && <p style={{ color: '#d6402f', fontWeight: 700 }}>{err}</p>}
      {!err && events.length === 0 && <p style={{ opacity: 0.6 }}>No events yet.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        {events.map((ev, i) => {
          const going = ev.i_reserved
          const full = ev.seats_left <= 0 && !going
          return (
            <div key={ev.id} className="card pop" data-buddy={`${ev.title}. ${ev.seats_left} seats left.`}
              style={{ animationDelay: i * 90 + 'ms', background: BG[i % BG.length], borderRadius: 28, overflow: 'hidden', padding: 0 }}>
              <EventCover title={ev.title} height={130} />
              <div style={{ padding: '16px 20px 20px' }}>
                <h3 style={{ margin: '0 0 4px' }}>{ev.title}</h3>
                <p style={{ margin: '0 0 14px', fontSize: '0.85rem', fontWeight: 500, color: 'rgba(27,19,64,0.7)' }}>
                  {fmtDay(ev.event_date)} {'\u00B7'} {ev.location} {'\u00B7'} {(teacher || admin) ? `${ev.seats_taken}/${ev.seat_limit} seats` : `${ev.seats_left} seats left`}
                </p>
                {admin ? null : teacher ? (
                  <button onClick={() => nav('/teacher/events')}
                    style={{ padding: '10px 28px', borderRadius: 999, border: '2.5px solid ' + INK, background: '#111', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
                    Open
                  </button>
                ) : (
                  <button disabled={full} onClick={() => toggle(ev)}
                    style={{ padding: '10px 28px', borderRadius: 999, border: '2.5px solid ' + INK, background: going ? '#C6F432' : '#111', color: going ? INK : 'white', fontWeight: 700, cursor: full ? 'default' : 'pointer', opacity: full ? 0.5 : 1 }}>
                    {full ? 'Full' : going ? 'Going!' : 'RSVP'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}