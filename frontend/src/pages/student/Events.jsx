import { useState, useEffect } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { fmtWhen, errText } from '../../utils/dates'

const C = { ink: '#1a1a2e', white: '#ffffff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6', violet: '#6c4dff' }
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({ background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px', boxShadow: `4px 4px 0 ${C.ink}` })
const btn = (bg) => ({ padding: '0.5rem 1.2rem', borderRadius: 999, border: `2.5px solid ${C.ink}`, background: bg, color: C.ink, fontFamily: FONT, fontWeight: 700, cursor: 'pointer' })

export default function StudentEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(null)

  const load = async () => {
    try {
      const res = await api.get('/events')
      setEvents(Array.isArray(res.data) ? res.data : [])
      setError('')
    } catch (e) {
      setError('Cannot load events. ' + errText(e))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  const toggle = async (ev) => {
    setBusy(ev.id); setMsg('')
    try {
      const res = ev.i_reserved ? await api.delete(`/events/${ev.id}/rsvp`) : await api.post(`/events/${ev.id}/rsvp`)
      setEvents((list) => list.map((x) => (x.id === ev.id ? res.data : x)))
    } catch (err) {
      setMsg(errText(err))
      load()
    } finally { setBusy(null) }
  }

  const COLORS = [C.sun, C.aqua, C.lime, C.coral]

  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: 1000, margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>Events</h1>
        <p style={{ margin: '0.4rem 0 1.5rem', opacity: 0.7 }}>Events your teachers made. Take a seat.</p>

        {msg && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{msg}</p>}
        {loading && <p>Loading...</p>}
        {error && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{error}</p>}
        {!loading && !error && events.length === 0 && <p>No events yet. Check back soon.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          {events.map((ev, i) => {
            const full = ev.seats_left <= 0 && !ev.i_reserved
            return (
              <div key={ev.id} style={{ ...card(COLORS[i % COLORS.length]), padding: '1.1rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>{ev.title}</h3>
                <p style={{ margin: '0.3rem 0', fontSize: '0.85rem', opacity: 0.75 }}>{ev.location}</p>
                <p style={{ margin: '0 0 0.6rem', fontSize: '0.85rem' }}>{fmtWhen(ev.event_date)}</p>
                <p style={{ margin: '0 0 0.7rem', fontWeight: 700, fontSize: '0.85rem' }}>{ev.seats_left} seats left of {ev.seat_limit}</p>
                <button
                  disabled={busy === ev.id || full}
                  onClick={() => toggle(ev)}
                  style={{ ...btn(ev.i_reserved ? C.white : C.violet), color: ev.i_reserved ? C.ink : C.white, opacity: full ? 0.5 : 1 }}
                >
                  {full ? 'Full' : ev.i_reserved ? '\u2713 Going (cancel)' : 'Take seat'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </DashboardLayout>
  )
}
