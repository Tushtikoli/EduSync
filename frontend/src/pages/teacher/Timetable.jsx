import { useState, useEffect, useCallback } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { errText } from '../../utils/dates'

const C = { ink: '#1a1a2e', white: '#ffffff', violet: '#6c4dff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6' }
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({ background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px', boxShadow: `4px 4px 0 ${C.ink}` })
const field = { padding: '0.65rem 0.9rem', borderRadius: 14, border: `2.5px solid ${C.ink}`, background: C.white, fontFamily: 'inherit', fontSize: '0.9rem', color: C.ink, width: '100%', boxSizing: 'border-box' }
const btn = (bg, col = C.ink) => ({ padding: '0.5rem 1.2rem', borderRadius: 999, border: `2.5px solid ${C.ink}`, background: bg, color: col, fontFamily: FONT, fontWeight: 700, cursor: 'pointer' })

const DEPTS = [
  { name: 'BSc IT', color: C.violet },
  { name: 'BCom', color: C.coral },
]
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SLOT_COLORS = [C.sun, C.aqua, C.lime, C.coral]
const blank = { day: 'Monday', start_time: '09:00', end_time: '10:00', subject: '', teacher_name: localStorage.getItem('full_name') || '', room: '' }

export default function TeacherTimetable() {
  const [dept, setDept] = useState('BSc IT')
  const [sem, setSem] = useState(5)
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState(blank)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/timetable/week', { params: { department: dept, semester: sem } })
      setSlots(Array.isArray(res.data) ? res.data : [])
      setError('')
    } catch (e) {
      setError('Cannot load timetable. ' + errText(e))
    } finally { setLoading(false) }
  }, [dept, sem])
  useEffect(() => { load() }, [load])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const add = async (e) => {
    e.preventDefault()
    setMsg('')
    if (!form.subject.trim() || !form.teacher_name.trim() || !form.room.trim()) { setMsg('Need subject, teacher and room.'); return }
    try {
      await api.post('/timetable', { ...form, department: dept, semester: sem })
      setForm({ ...blank, day: form.day, start_time: form.end_time, end_time: '', teacher_name: form.teacher_name })
      setMsg('Slot added to ' + dept + '!')
      load()
    } catch (err) { setMsg('Failed. ' + errText(err)) }
  }

  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.subject} (${s.day} ${s.start_time})?`)) return
    try { await api.delete('/timetable/' + s.id); load() }
    catch (err) { setMsg('Delete failed. ' + errText(err)) }
  }

  const seedBcom = async () => {
    setMsg('')
    try { const r = await api.post('/timetable/seed-bcom'); setMsg(r.data.message); setSem(5); load() }
    catch (err) { setMsg('Failed. ' + errText(err)) }
  }

  const color = DEPTS.find((d) => d.name === dept).color

  return (
    <DashboardLayout role="teacher">
      <div style={{ maxWidth: 1100, margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>Timetable</h1>
        <p style={{ margin: '0.4rem 0 1.2rem', opacity: 0.7 }}>Pick a department. Add or remove classes for the week.</p>

        <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.2rem' }}>
          {DEPTS.map((d) => (
            <button key={d.name} onClick={() => setDept(d.name)}
              style={{ ...btn(dept === d.name ? d.color : C.white, dept === d.name ? C.white : C.ink), boxShadow: dept === d.name ? `3px 3px 0 ${C.ink}` : 'none' }}>
              {d.name}
            </button>
          ))}
          <select value={sem} onChange={(e) => setSem(Number(e.target.value))} style={{ ...field, width: 'auto' }}>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Semester {n}</option>)}
          </select>
        </div>

        <form onSubmit={add} style={{ ...card(C.sun), padding: '1.1rem', marginBottom: '1.5rem', display: 'grid', gap: '0.7rem', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          <select style={field} value={form.day} onChange={set('day')}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
          <input style={field} type="time" value={form.start_time} onChange={set('start_time')} />
          <input style={field} type="time" value={form.end_time} onChange={set('end_time')} />
          <input style={field} placeholder="Subject" value={form.subject} onChange={set('subject')} />
          <input style={field} placeholder="Teacher" value={form.teacher_name} onChange={set('teacher_name')} />
          <input style={field} placeholder="Room" value={form.room} onChange={set('room')} />
          <button type="submit" style={btn(C.lime)}>Add to {dept}</button>
          {msg && <p style={{ gridColumn: '1 / -1', margin: 0, fontWeight: 600 }}>{msg}</p>}
        </form>

        {loading && <p>Loading...</p>}
        {error && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{error}</p>}
        {!loading && !error && slots.length === 0 && <p>No classes for {dept} semester {sem} yet. Add one above.</p>}
        {!loading && !error && slots.length === 0 && dept === 'BCom' && sem === 5 && (
          <button onClick={seedBcom} style={{ ...btn(C.aqua), marginBottom: '1rem' }}>Add sample BCom week</button>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.8rem', alignItems: 'start' }}>
          {DAYS.map((day) => {
            const list = slots.filter((s) => s.day === day).sort((a, b) => a.start_time.localeCompare(b.start_time))
            return (
              <div key={day}>
                <div style={{ ...card(color), padding: '0.5rem', textAlign: 'center', color: C.white, fontWeight: 700, marginBottom: '0.7rem' }}>{day.slice(0, 3)}</div>
                {list.length === 0 && <p style={{ textAlign: 'center', opacity: 0.5, fontSize: '0.8rem' }}>Free</p>}
                {list.map((s, i) => (
                  <div key={s.id} style={{ ...card(SLOT_COLORS[i % SLOT_COLORS.length]), padding: '0.7rem', marginBottom: '0.7rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>{s.start_time} - {s.end_time}</div>
                    <div style={{ fontWeight: 700, margin: '0.2rem 0' }}>{s.subject}</div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.8 }}>{s.teacher_name} {'\u00B7'} {s.room}</div>
                    <button onClick={() => remove(s)} style={{ ...btn(C.white), padding: '0.2rem 0.7rem', fontSize: '0.75rem', marginTop: '0.5rem' }}>Delete</button>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </DashboardLayout>
  )
}
