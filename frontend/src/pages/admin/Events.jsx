import { useState, useEffect } from 'react'
import api from '../../services/api'
import { fmtWhen, parseUtc, errText } from '../../utils/dates'
import EventCover from '../../components/EventCover'
import { Page, Btn, Field, Notice, Pill, C, card, inputStyle } from '../../components/admin/ui'

const EMPTY = { title: '', location: '', event_date: '', seat_limit: 60 }

export default function AdminEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [open, setOpen] = useState(null)
  const [people, setPeople] = useState([])

  const load = async () => {
    try {
      const r = await api.get('/events', { params: { include_past: true } })
      setEvents(Array.isArray(r.data) ? r.data : [])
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
    if (!form.title.trim() || !form.event_date) { setMsg('Need title and date.'); return }
    try {
      await api.post('/events', {
        title: form.title.trim(),
        location: form.location,
        event_date: new Date(form.event_date).toISOString(),
        seat_limit: Math.min(Math.max(Number(form.seat_limit) || 60, 1), 60),
      })
      setForm(EMPTY)
      setMsg('Event made.')
      load()
    } catch (err) {
      setMsg('Failed. ' + errText(err))
    }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this event? Seats go away too.')) return
    try {
      await api.delete('/events/' + id)
      if (open === id) setOpen(null)
      setMsg('Event deleted.')
      load()
    } catch (err) { setMsg('Delete failed. ' + errText(err)) }
  }

  const toggleWho = async (id) => {
    if (open === id) { setOpen(null); return }
    try {
      const r = await api.get(`/events/${id}/reservations`)
      setPeople(r.data || [])
      setOpen(id)
    } catch (err) { setMsg('Cannot load list. ' + errText(err)) }
  }

  const isPast = (ev) => { const d = parseUtc(ev.event_date); return d && d < new Date() }

  return (
    <Page title="Events" sub="Make events for the whole campus. Students see them and take a seat. Limit 60.">
      <form onSubmit={create} style={{ ...card, background: C.yellow, marginBottom: 22, display: 'grid',
        gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'end' }}>
        <Field label="Title"><input style={inputStyle} placeholder="Seminar, Sports day..." value={form.title} onChange={set('title')} /></Field>
        <Field label="Location"><input style={inputStyle} placeholder="Auditorium" value={form.location} onChange={set('location')} /></Field>
        <Field label="Date and time"><input style={inputStyle} type="datetime-local" value={form.event_date} onChange={set('event_date')} /></Field>
        <Field label="Seats (max 60)"><input style={inputStyle} type="number" min="1" max="60" value={form.seat_limit} onChange={set('seat_limit')} /></Field>
        <div style={{ marginBottom: 12 }}><Btn type="submit" kind="good">Make event</Btn></div>
      </form>

      <Notice kind={msg.startsWith('Event') ? 'ok' : 'error'}>{msg}</Notice>
      <Notice>{error}</Notice>
      {loading && <p>Loading...</p>}
      {!loading && !error && events.length === 0 && <p style={{ color: '#5b5680' }}>No events yet. Make the first one above.</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
        {events.map((ev) => (
          <div key={ev.id} style={{ ...card, padding: 0, overflow: 'hidden', opacity: isPast(ev) ? 0.6 : 1 }}>
            <EventCover title={ev.title} height={130} />
            <div style={{ padding: '1rem' }}>
              <h3 style={{ margin: 0, fontFamily: 'Fredoka, sans-serif', color: C.ink }}>{ev.title}{isPast(ev) ? ' (over)' : ''}</h3>
              <p style={{ margin: '4px 0', fontSize: '0.85rem', color: '#5b5680' }}>{ev.location}</p>
              <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: C.ink }}>{fmtWhen(ev.event_date)}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <Pill text={`${ev.seats_taken} / ${ev.seat_limit} seats`} />
                <Btn small kind="plain" onClick={() => toggleWho(ev.id)}>{open === ev.id ? 'Hide' : 'Who?'}</Btn>
                <Btn small kind="danger" onClick={() => remove(ev.id)}>Delete</Btn>
              </div>
              {open === ev.id && (
                <ul style={{ margin: '12px 0 0', paddingLeft: 18, fontSize: '0.85rem', color: C.ink }}>
                  {people.length === 0 && <li style={{ listStyle: 'none', marginLeft: -18 }}>No student yet.</li>}
                  {people.map((p) => <li key={p.student_id}>{p.student_name} <span style={{ opacity: 0.6 }}>({p.student_email})</span></li>)}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>
    </Page>
  )
}
