import { useState, useEffect } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { fmtWhen, parseUtc, errText } from '../../utils/dates'
import EventCover from '../../components/EventCover'

const C = { ink: '#1a1a2e', white: '#ffffff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6' }
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({ background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px', boxShadow: `4px 4px 0 ${C.ink}` })
const field = { padding: '0.7rem 1rem', borderRadius: 14, border: `2.5px solid ${C.ink}`, background: C.white, fontFamily: 'inherit', fontSize: '0.9rem', color: C.ink, width: '100%', boxSizing: 'border-box' }
const btn = (bg) => ({ padding: '0.5rem 1.1rem', borderRadius: 999, border: `2.5px solid ${C.ink}`, background: bg, color: C.ink, fontFamily: FONT, fontWeight: 700, cursor: 'pointer' })

export default function TeacherEvents() {
  const [events, setEvents] = useState([])
  const [myIds, setMyIds] = useState(new Set())
  const [tab, setTab] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ title: '', location: '', event_date: '', seat_limit: 60 })
  const [open, setOpen] = useState(null)
  const [people, setPeople] = useState([])

  const load = async () => {
    try {
      const [all, mine] = await Promise.all([
        api.get('/events', { params: { include_past: true } }),
        api.get('/events', { params: { mine: true, include_past: true } }),
      ])
      setEvents(Array.isArray(all.data) ? all.data : [])
      setMyIds(new Set((Array.isArray(mine.data) ? mine.data : []).map((e) => e.id)))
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
  const shown = tab === 'mine' ? events.filter((e) => myIds.has(e.id)) : events

  return (
    <DashboardLayout role="teacher">
      <div style={{ maxWidth: 1000, margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>Events</h1>
        <p style={{ margin: '0.4rem 0 1.5rem', opacity: 0.7 }}>Make an event. Students see it and take a seat. Limit 60.</p>

        <form onSubmit={create} style={{ ...card(C.sun), padding: '1.25rem', marginBottom: '1.5rem', display: 'grid', gap: '0.8rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <input style={field} placeholder="Title (Hackathon, Seminar, Sports...)" value={form.title} onChange={set('title')} />
          <input style={field} placeholder="Location" value={form.location} onChange={set('location')} />
          <input style={field} type="datetime-local" value={form.event_date} onChange={set('event_date')} />
          <input style={field} type="number" min="1" max="60" value={form.seat_limit} onChange={set('seat_limit')} />
          <button type="submit" style={btn(C.lime)}>Make event</button>
          {msg && <p style={{ gridColumn: '1 / -1', fontWeight: 600, margin: 0 }}>{msg}</p>}
        </form>

        <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem' }}>
          <button style={btn(tab === 'all' ? C.lime : C.white)} onClick={() => setTab('all')}>All events ({events.length})</button>
          <button style={btn(tab === 'mine' ? C.lime : C.white)} onClick={() => setTab('mine')}>My events ({myIds.size})</button>
        </div>

        {loading && <p>Loading...</p>}
        {error && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{error}</p>}
        {!loading && !error && shown.length === 0 && <p>No events here yet.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
          {shown.map((ev) => {
            const own = myIds.has(ev.id)
            return (
              <div key={ev.id} style={{ ...card(C.white), overflow: 'hidden', opacity: isPast(ev) ? 0.6 : 1 }}>
                <EventCover title={ev.title} height={130} />
                <div style={{ padding: '1.1rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>{ev.title}{isPast(ev) ? ' (over)' : ''}</h3>
                  <p style={{ opacity: 0.7, fontSize: '0.85rem', margin: '0.3rem 0' }}>{ev.location}</p>
                  <p style={{ fontSize: '0.85rem', margin: '0 0 0.6rem' }}>{fmtWhen(ev.event_date)}</p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ ...btn(C.aqua), cursor: 'default' }}>{ev.seats_taken} / {ev.seat_limit} seats</span>
                    {own ? (
                      <>
                        <button style={btn(C.white)} onClick={() => toggleWho(ev.id)}>{open === ev.id ? 'Hide' : 'Who?'}</button>
                        <button style={btn(C.coral)} onClick={() => remove(ev.id)}>Delete</button>
                      </>
                    ) : (
                      <span style={{ ...btn(C.white), cursor: 'default', opacity: 0.7 }}>By another teacher</span>
                    )}
                  </div>
                  {open === ev.id && (
                    <ul style={{ margin: '0.8rem 0 0', paddingLeft: '1.1rem', fontSize: '0.85rem' }}>
                      {people.length === 0 && <li style={{ listStyle: 'none', marginLeft: '-1.1rem' }}>No student yet.</li>}
                      {people.map((p) => <li key={p.student_id}>{p.student_name} <span style={{ opacity: 0.6 }}>({p.student_email})</span></li>)}
                    </ul>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </DashboardLayout>
  )
}