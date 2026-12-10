import { useState, useEffect } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { fmtWhen, parseUtc, errText } from '../../utils/dates'

const C = { ink: '#1a1a2e', white: '#ffffff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6' }
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({ background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px', boxShadow: `4px 4px 0 ${C.ink}` })
const field = { padding: '0.7rem 1rem', borderRadius: 14, border: `2.5px solid ${C.ink}`, background: C.white, fontFamily: 'inherit', fontSize: '0.9rem', color: C.ink, width: '100%', boxSizing: 'border-box' }
const btn = (bg) => ({ padding: '0.5rem 1.1rem', borderRadius: 999, border: `2.5px solid ${C.ink}`, background: bg, color: C.ink, fontFamily: FONT, fontWeight: 700, cursor: 'pointer' })

export default function TeacherEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ title: '', location: '', event_date: '', seat_limit: 60 })
  const [open, setOpen] = useState(null)      // event id whose seat list is open
  const [people, setPeople] = useState([])

  const load = async () => {
    try {
      const res = await api.get('/events', { params: { mine: true, include_past: true } })
      setEvents(Array.isArray(res.data) ? res.data : [])
      setError('')
    } catch (e) {
      setError('Cannot load events. ' + errText(e))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const create = async (e) => {
    e.preventDefault()
    setMsg('')
    if (!form.title || !form.event_date) { setMsg('Need title and date.'); return }
    try {
      await api.post('/events', {
        title: form.title,
        location: form.location,
        // datetime-local = your local time. Send as real UTC so time not shift.
        event_date: new Date(form.event_date).toISOString(),
        seat_limit: Math.min(Math.max(Number(form.seat_limit) || 60, 1), 60),
      })
      setForm({ title: '', location: '', event_date: '', seat_limit: 60 })
      setMsg('Event made!')
      load()
    } catch (err) {
      setMsg('Failed. ' + errText(err))
    }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this event? Seats go away too.')) return
    try { await api.delete('/events/' + id); if (open === id) setOpen(null); load() }
    catch (err) { setMsg('Delete failed. ' + errText(err)) }
  }

  const toggleWho = async (id) => {
    if (open === id) { setOpen(null); return }
    try {
      const res = await api.get(`/events/${id}/reservations`)
      setPeople(res.data || [])
      setOpen(id)
    } catch (err) { setMsg('Cannot load list. ' + errText(err)) }
  }

  const isPast = (ev) => { const d = parseUtc(ev.event_date); return d && d < new Date() }

  return (
    <DashboardLayout role="teacher">
      <div style={{ maxWidth: 1000, margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>Events</h1>
        <p style={{ margin: '0.4rem 0 1.5rem', opacity: 0.7 }}>Make an event. Students see it and take a seat. Limit 60.</p>

        <form onSubmit={create} style={{ ...card(C.sun), padding: '1.25rem', marginBottom: '1.5rem', display: 'grid', gap: '0.8rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <input style={field} placeholder="Title" value={form.title} onChange={set('title')} />
          <input style={field} placeholder="Location" value={form.location} onChange={set('location')} />
          <input style={field} type="datetime-local" value={form.event_date} onChange={set('event_date')} />
          <input style={field} type="number" min="1" max="60" value={form.seat_limit} onChange={set('seat_limit')} />
          <button type="submit" style={btn(C.lime)}>Make event</button>
          {msg && <p style={{ gridColumn: '1 / -1', fontWeight: 600, margin: 0 }}>{msg}</p>}
        </form>

        {loading && <p>Loading...</p>}
        {error && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{error}</p>}
        {!loading && !error && events.length === 0 && <p>No events yet. Make one above.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          {events.map((ev) => (
            <div key={ev.id} style={{ ...card(C.white), padding: '1.1rem', opacity: isPast(ev) ? 0.6 : 1 }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>{ev.title}{isPast(ev) ? ' (over)' : ''}</h3>
              <p style={{ opacity: 0.7, fontSize: '0.85rem', margin: '0.3rem 0' }}>{ev.location}</p>
              <p style={{ fontSize: '0.85rem', margin: '0 0 0.6rem' }}>{fmtWhen(ev.event_date)}</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ ...btn(C.aqua), cursor: 'default' }}>{ev.seats_taken} / {ev.seat_limit} seats</span>
                <button style={btn(C.white)} onClick={() => toggleWho(ev.id)}>{open === ev.id ? 'Hide' : 'Who?'}</button>
                <button style={btn(C.coral)} onClick={() => remove(ev.id)}>Delete</button>
              </div>
              {open === ev.id && (
                <ul style={{ margin: '0.8rem 0 0', paddingLeft: '1.1rem', fontSize: '0.85rem' }}>
                  {people.length === 0 && <li style={{ listStyle: 'none', marginLeft: '-1.1rem' }}>No student yet.</li>}
                  {people.map((p) => <li key={p.student_id}>{p.student_name} <span style={{ opacity: 0.6 }}>({p.student_email})</span></li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
