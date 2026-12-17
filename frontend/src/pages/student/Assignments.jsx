import { useState, useEffect } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { errText } from '../../utils/dates'

const MAX_MB = 10
const OK_EXT = ['.pdf', '.doc', '.docx']

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [picked, setPicked] = useState({})   // assignment id -> File
  const [busy, setBusy] = useState({})
  const [notes, setNotes] = useState({})     // assignment id -> { ok, text }

  const load = () =>
    api.get('/assignments/mine', {
      params: {
        department: localStorage.getItem('department') || undefined,
        semester: localStorage.getItem('semester') || undefined,
      },
    })
      .then(res => setAssignments(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const getDaysLeft = (deadline) => {
    const diff = new Date(deadline) - new Date()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }

  const getUrgencyColor = (days) => {
    if (days <= 0) return '#ef4444'
    if (days <= 2) return '#ef4444'
    if (days <= 5) return '#f59e0b'
    return '#10b981'
  }

  const note = (id, ok, text) => setNotes(p => ({ ...p, [id]: { ok, text } }))

  const pick = (id, file) => {
    if (!file) return
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
    if (!OK_EXT.includes(ext)) { note(id, false, 'Only PDF, DOC or DOCX allowed.'); return }
    if (file.size > MAX_MB * 1024 * 1024) { note(id, false, `File too big. Max ${MAX_MB} MB.`); return }
    setPicked(p => ({ ...p, [id]: file }))
    note(id, true, '')
  }

  const submit = async (a) => {
    const file = picked[a.id]
    if (!file) { note(a.id, false, 'Choose a file first.'); return }
    setBusy(p => ({ ...p, [a.id]: true }))
    try {
      const fd = new FormData()
      fd.append('file', file)
      await api.post(`/assignments/${a.id}/submit`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setPicked(p => { const n = { ...p }; delete n[a.id]; return n })
      note(a.id, true, 'Submitted!')
      await load()
    } catch (err) {
      note(a.id, false, errText(err))
    } finally {
      setBusy(p => ({ ...p, [a.id]: false }))
    }
  }

  const fmt = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

  return (
    <DashboardLayout role="student">
      <div style={{maxWidth: '1000px', margin: '0 auto'}}>
        <div style={{marginBottom: '2rem'}}>
          <h1 style={{
            fontSize: '1.75rem', fontWeight: '800',
            color: '#1e293b', letterSpacing: '-0.02em'
          }}>
            Assignments 📋
          </h1>
          <p style={{color: '#94a3b8', marginTop: '0.25rem'}}>
            Track and submit your assignments
          </p>
        </div>

        {loading ? (
          <div style={{textAlign: 'center', padding: '4rem'}}>
            <p style={{color: '#94a3b8'}}>Loading assignments...</p>
          </div>
        ) : assignments.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '4rem',
            background: 'white', borderRadius: '20px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)'
          }}>
            <p style={{fontSize: '3rem'}}>✅</p>
            <p style={{color: '#1e293b', fontWeight: '600', marginTop: '1rem'}}>All caught up!</p>
            <p style={{color: '#94a3b8', marginTop: '0.5rem'}}>No pending assignments</p>
          </div>
        ) : (
          <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
            {assignments.map((a) => {
              const sub = a.submission
              const graded = sub && sub.marks !== null && sub.marks !== undefined
              const daysLeft = getDaysLeft(a.deadline)
              const urgencyColor = sub ? '#10b981' : getUrgencyColor(daysLeft)
              const note_ = notes[a.id]
              return (
                <div className="es-tile" key={a.id} style={{
                  background: 'white', borderRadius: '20px', padding: '1.5rem',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                  border: '1px solid #f1f5f9',
                  borderLeft: `5px solid ${urgencyColor}`,
                }}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem'}}>
                    <div style={{flex: 1}}>
                      <h3 style={{fontSize: '1.1rem', fontWeight: '700', color: '#1e293b'}}>
                        {a.title}
                      </h3>
                      <p style={{fontSize: '0.875rem', color: '#94a3b8', marginTop: '0.25rem'}}>
                        {a.subject} · {a.teacher_name} · out of {a.max_marks}
                      </p>
                    </div>
                    <span style={{
                      background: urgencyColor + '15',
                      color: urgencyColor,
                      borderRadius: '999px',
                      padding: '0.35rem 1rem',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      whiteSpace: 'nowrap',
                      marginLeft: '1rem',
                    }}>
                      {graded ? `Graded ${sub.marks}/${a.max_marks}`
                        : sub ? (sub.is_late ? 'Submitted (late)' : 'Submitted ✓')
                        : daysLeft <= 0 ? 'Overdue!' : daysLeft === 1 ? 'Due tomorrow!' : `${daysLeft} days left`}
                    </span>
                  </div>
                  {a.description && (
                    <p style={{
                      fontSize: '0.875rem', color: '#64748b',
                      background: '#f8fafc', borderRadius: '10px',
                      padding: '0.75rem', marginBottom: '0.75rem',
                      lineHeight: '1.6'
                    }}>
                      {a.description}
                    </p>
                  )}

                  {sub && (
                    <div style={{
                      background: '#ecfdf5', borderRadius: '10px', padding: '0.75rem',
                      marginBottom: '0.75rem', fontSize: '0.85rem', color: '#065f46', lineHeight: '1.6'
                    }}>
                      <div>📎 {sub.file_name || 'Submitted'} · {fmt(sub.submitted_at)}</div>
                      {graded && <div><b>Marks:</b> {sub.marks} / {a.max_marks}</div>}
                      {sub.remark && <div><b>Teacher remark:</b> {sub.remark}</div>}
                      {!graded && !sub.remark && <div>Waiting for teacher to check.</div>}
                    </div>
                  )}

                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap'}}>
                    <p style={{fontSize: '0.8rem', color: '#94a3b8'}}>
                      📅 Due: {new Date(a.deadline).toLocaleDateString('en-IN', {
                        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </p>

                    {!graded && (
                      <div style={{display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap'}}>
                        <input type="file" accept=".pdf,.doc,.docx"
                          onChange={e => pick(a.id, e.target.files[0])}
                          style={{fontSize: '0.8rem', maxWidth: '230px'}} />
                        <button
                          disabled={busy[a.id]}
                          onClick={() => submit(a)}
                          style={{
                            background: '#2563eb', color: 'white',
                            border: 'none', borderRadius: '10px',
                            padding: '0.5rem 1.25rem',
                            fontSize: '0.875rem', fontWeight: '600',
                            cursor: busy[a.id] ? 'wait' : 'pointer',
                            opacity: busy[a.id] ? 0.6 : 1,
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#1d4ed8'}
                          onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
                        >
                          {busy[a.id] ? 'Uploading...' : sub ? 'Replace File' : 'Submit Assignment'}
                        </button>
                      </div>
                    )}
                  </div>
                  {note_ && note_.text && (
                    <p style={{marginTop: '0.6rem', fontSize: '0.82rem', fontWeight: '600', color: note_.ok ? '#059669' : '#dc2626'}}>
                      {note_.text}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
