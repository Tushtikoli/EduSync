import { useState, useEffect, useCallback } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { errText } from '../../utils/dates'

const C = { ink: '#1a1a2e', white: '#ffffff', violet: '#6c4dff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6' }
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({ background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px', boxShadow: `4px 4px 0 ${C.ink}` })
const field = { padding: '0.65rem 0.9rem', borderRadius: 14, border: `2.5px solid ${C.ink}`, background: C.white, fontFamily: 'inherit', fontSize: '0.9rem', color: C.ink, width: '100%', boxSizing: 'border-box' }
const btn = (bg, col = C.ink) => ({ padding: '0.5rem 1.2rem', borderRadius: 999, border: `2.5px solid ${C.ink}`, background: bg, color: col, fontFamily: FONT, fontWeight: 700, cursor: 'pointer' })
const tag = (bg, col = C.ink) => ({ display: 'inline-block', padding: '0.15rem 0.7rem', borderRadius: 999, border: `2px solid ${C.ink}`, background: bg, color: col, fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap' })

const DEPTS = [
  { name: 'BSc IT', color: C.violet },
  { name: 'BCom', color: C.coral },
]
const SUBJECTS = {
  'BSc IT': ['Data Structures', 'Web Technology', 'Database Management'],
  BCom: ['Financial Accounting', 'Business Law', 'Business Economics', 'Corporate Accounting', 'Cost Accounting', 'Taxation'],
}
const CARD_COLORS = [C.sun, C.aqua, C.lime, C.coral]
const QUICK = ['Very good', 'Good', 'Improve']

const pad = (n) => String(n).padStart(2, '0')
const defaultDeadline = () => {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  d.setHours(23, 59, 0, 0)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fmt = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const makeBlank = () => ({ title: '', subject: '', description: '', deadline: defaultDeadline(), max_marks: 10 })

export default function TeacherAssignments() {
  const [dept, setDept] = useState('BSc IT')
  const [sem, setSem] = useState(5)
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState(makeBlank())
  const [open, setOpen] = useState(null)        // assignment id being viewed
  const [detail, setDetail] = useState(null)    // { submitted, pending }
  const [detailLoading, setDetailLoading] = useState(false)
  const [edits, setEdits] = useState({})        // subId -> { marks, remark }
  const [rowMsg, setRowMsg] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/assignments/teacher', { params: { department: dept, semester: sem } })
      setList(Array.isArray(res.data) ? res.data : [])
      setError('')
    } catch (e) {
      setError('Cannot load assignments. ' + errText(e))
    } finally { setLoading(false) }
  }, [dept, sem])
  useEffect(() => { load(); setOpen(null); setDetail(null) }, [load])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const post = async (e) => {
    e.preventDefault()
    setMsg('')
    if (!form.title.trim() || !form.subject.trim()) { setMsg('Need title and subject.'); return }
    if (!form.deadline) { setMsg('Pick a deadline.'); return }
    try {
      await api.post('/assignments/', {
        title: form.title, subject: form.subject, description: form.description,
        department: dept, semester: String(sem), deadline: form.deadline,
        max_marks: Number(form.max_marks) || 10,
      })
      setForm({ ...makeBlank(), subject: form.subject })
      setMsg('Posted to ' + dept + ' semester ' + sem + '!')
      load()
    } catch (err) { setMsg('Failed. ' + errText(err)) }
  }

  const remove = async (a) => {
    if (!window.confirm(`Delete "${a.title}"? Submissions and files go too.`)) return
    try {
      await api.delete('/assignments/' + a.id)
      if (open === a.id) { setOpen(null); setDetail(null) }
      load()
    } catch (err) { setMsg('Delete failed. ' + errText(err)) }
  }

  const view = async (a) => {
    if (open === a.id) { setOpen(null); setDetail(null); return }
    setOpen(a.id); setDetail(null); setDetailLoading(true); setEdits({}); setRowMsg({})
    try {
      const res = await api.get(`/assignments/${a.id}/submissions`)
      setDetail(res.data)
      const e = {}
      res.data.submitted.forEach((s) => { e[s.id] = { marks: s.marks ?? '', remark: s.remark ?? '' } })
      setEdits(e)
    } catch (err) { setMsg('Cannot load submissions. ' + errText(err)) }
    finally { setDetailLoading(false) }
  }

  const setEdit = (id, k, v) => setEdits((p) => ({ ...p, [id]: { ...p[id], [k]: v } }))

  const save = async (s, max) => {
    const ed = edits[s.id] || {}
    setRowMsg((p) => ({ ...p, [s.id]: '' }))
    try {
      const res = await api.put(`/assignments/submissions/${s.id}/grade`, {
        marks: ed.marks === '' || ed.marks == null ? null : Number(ed.marks),
        remark: ed.remark || '',
      })
      setDetail((d) => ({ ...d, submitted: d.submitted.map((x) => (x.id === s.id ? res.data : x)) }))
      setRowMsg((p) => ({ ...p, [s.id]: 'Saved!' }))
    } catch (err) { setRowMsg((p) => ({ ...p, [s.id]: 'Failed. ' + errText(err) })) }
  }

  const download = async (s) => {
    try {
      const res = await api.get(`/assignments/submissions/${s.id}/file`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = s.file_name || 'submission'
      document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
    } catch (err) { setRowMsg((p) => ({ ...p, [s.id]: 'Download failed.' })) }
  }

  const color = DEPTS.find((d) => d.name === dept).color
  const now = new Date()

  return (
    <DashboardLayout role="teacher">
      <div style={{ maxWidth: 1100, margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>Assignments</h1>
        <p style={{ margin: '0.4rem 0 1.2rem', opacity: 0.7 }}>Post work, set a deadline, see who submitted, give marks and a remark.</p>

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

        <form onSubmit={post} style={{ ...card(C.sun), padding: '1.1rem', marginBottom: '1.5rem', display: 'grid', gap: '0.7rem', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
          <input style={field} placeholder="Title" value={form.title} onChange={set('title')} />
          <input style={field} placeholder="Subject" list="subject-list" value={form.subject} onChange={set('subject')} />
          <datalist id="subject-list">{(SUBJECTS[dept] || []).map((s) => <option key={s} value={s} />)}</datalist>
          <input style={field} type="datetime-local" value={form.deadline} onChange={set('deadline')} title="Deadline" />
          <input style={field} type="number" min="1" max="1000" placeholder="Max marks" value={form.max_marks} onChange={set('max_marks')} title="Max marks" />
          <textarea style={{ ...field, gridColumn: '1 / -1', minHeight: 70, resize: 'vertical' }} placeholder="What should students do?" value={form.description} onChange={set('description')} />
          <button type="submit" style={btn(C.lime)}>Post to {dept}</button>
          {msg && <p style={{ gridColumn: '1 / -1', margin: 0, fontWeight: 600 }}>{msg}</p>}
        </form>

        {loading && <p>Loading...</p>}
        {error && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{error}</p>}
        {!loading && !error && list.length === 0 && <p>No assignments for {dept} semester {sem} yet. Post one above.</p>}

        <div style={{ display: 'grid', gap: '1rem' }}>
          {list.map((a, i) => {
            const overdue = new Date(a.deadline) < now
            const isOpen = open === a.id
            return (
              <div key={a.id}>
                <div style={{ ...card(CARD_COLORS[i % CARD_COLORS.length]), padding: '1rem 1.1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>{a.title}</div>
                      <div style={{ fontSize: '0.85rem', opacity: 0.8, marginTop: 2 }}>{a.subject} {'\u00B7'} {a.teacher_name} {'\u00B7'} out of {a.max_marks}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      {overdue ? <span style={tag(C.ink, C.white)}>Overdue</span> : <span style={tag(C.white)}>Open</span>}
                      <span style={tag(C.white)}>Due {fmt(a.deadline)}</span>
                      <span style={tag(C.violet, C.white)}>{a.submitted_count} / {a.total_students} submitted</span>
                    </div>
                  </div>
                  {a.description && <p style={{ margin: '0.7rem 0 0', lineHeight: 1.5 }}>{a.description}</p>}
                  <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.9rem' }}>
                    <button onClick={() => view(a)} style={btn(isOpen ? C.ink : C.violet, C.white)}>{isOpen ? 'Hide' : 'Submitted / Pending'}</button>
                    <button onClick={() => remove(a)} style={btn(C.white)}>Delete</button>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ ...card(C.white), padding: '1rem', marginTop: '0.7rem', display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'start' }}>
                    {detailLoading && <p>Loading...</p>}
                    {detail && (
                      <>
                        <div>
                          <div style={{ ...card(C.lime), padding: '0.4rem', textAlign: 'center', fontWeight: 700, marginBottom: '0.7rem' }}>Submitted ({detail.submitted.length})</div>
                          {detail.submitted.length === 0 && <p style={{ opacity: 0.6, textAlign: 'center' }}>Nobody yet.</p>}
                          {detail.submitted.map((s) => {
                            const ed = edits[s.id] || { marks: '', remark: '' }
                            return (
                              <div key={s.id} style={{ ...card(C.white), padding: '0.8rem', marginBottom: '0.8rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <div style={{ fontWeight: 700 }}>{s.student_name}</div>
                                  <div style={{ fontSize: '0.8rem' }}>
                                    {fmt(s.submitted_at)} {s.is_late && <span style={tag(C.coral)}>Late</span>}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', margin: '0.5rem 0', flexWrap: 'wrap' }}>
                                  {s.has_file
                                    ? <button onClick={() => download(s)} style={{ ...btn(C.aqua), padding: '0.25rem 0.8rem', fontSize: '0.8rem' }}>Download {s.file_name}</button>
                                    : <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>No file</span>}
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                                  <input type="number" min="0" max={a.max_marks} step="0.5" placeholder="Marks" value={ed.marks}
                                    onChange={(e) => setEdit(s.id, 'marks', e.target.value)} style={{ ...field, width: 90 }} />
                                  <span style={{ fontWeight: 700 }}>/ {a.max_marks}</span>
                                </div>
                                <input placeholder="Short remark" maxLength={500} value={ed.remark}
                                  onChange={(e) => setEdit(s.id, 'remark', e.target.value)} style={field} />
                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.5rem', alignItems: 'center' }}>
                                  {QUICK.map((q) => (
                                    <button key={q} type="button" onClick={() => setEdit(s.id, 'remark', q)}
                                      style={{ ...btn(ed.remark === q ? C.sun : C.white), padding: '0.2rem 0.7rem', fontSize: '0.78rem' }}>{q}</button>
                                  ))}
                                  <button type="button" onClick={() => save(s, a.max_marks)} style={{ ...btn(C.violet, C.white), padding: '0.25rem 1rem', marginLeft: 'auto' }}>Save</button>
                                </div>
                                {rowMsg[s.id] && <p style={{ margin: '0.4rem 0 0', fontSize: '0.8rem', fontWeight: 600 }}>{rowMsg[s.id]}</p>}
                              </div>
                            )
                          })}
                        </div>
                        <div>
                          <div style={{ ...card(C.coral), padding: '0.4rem', textAlign: 'center', fontWeight: 700, marginBottom: '0.7rem' }}>Pending ({detail.pending.length})</div>
                          {detail.pending.length === 0 && <p style={{ opacity: 0.6, textAlign: 'center' }}>Everyone submitted!</p>}
                          {detail.pending.map((p) => (
                            <div key={p.student_id} style={{ ...card(C.white), padding: '0.6rem 0.8rem', marginBottom: '0.6rem', boxShadow: `3px 3px 0 ${C.ink}` }}>
                              <div style={{ fontWeight: 700 }}>{p.student_name}</div>
                              {p.student_email && <div style={{ fontSize: '0.78rem', opacity: 0.7 }}>{p.student_email}</div>}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </DashboardLayout>
  )
}
