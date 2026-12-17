import { useEffect, useState } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const INK = '#1B1340'
const PASS_PCT = 35
const token = () => localStorage.getItem('token')

const call = async (path, method = 'GET', body) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Something went wrong')
  return data
}

const box = { border: `2.5px solid ${INK}`, borderRadius: 16, padding: 18, background: 'white', marginBottom: 18, boxShadow: `4px 4px 0 ${INK}` }
const input = { padding: '9px 12px', borderRadius: 10, border: `2px solid ${INK}`, fontSize: 14 }
const btn = (bg) => ({ padding: '10px 20px', borderRadius: 999, background: bg, color: INK, border: `2.5px solid ${INK}`, fontWeight: 800, cursor: 'pointer' })
const th = { padding: '10px 8px', textAlign: 'left', borderBottom: `2.5px solid ${INK}`, background: '#FFF3C4', whiteSpace: 'nowrap' }
const td = { padding: '8px', borderBottom: '1px solid #eee' }

export default function TeacherResult() {
  const [dept, setDept] = useState('')
  const [sem, setSem] = useState('')
  const [exam, setExam] = useState('')
  const [sheet, setSheet] = useState(null)
  const [students, setStudents] = useState([])
  const [subjects, setSubjects] = useState([]) // [{name, max}]
  const [marks, setMarks] = useState({}) // { studentId: { subject: '62' } }
  const [subName, setSubName] = useState('')
  const [subMax, setSubMax] = useState('100')
  const [search, setSearch] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 6000); return () => clearTimeout(t) }, [msg])

  useEffect(() => {
    call('/teacher/students').then(setStudents).catch((e) => setMsg(e.message))
  }, [])

  const load = (s) => {
    const subs = []
    const m = {}
    s.entries.forEach((e) => {
      if (!subs.find((x) => x.name === e.subject)) subs.push({ name: e.subject, max: e.max_marks })
      m[e.student_id] = { ...(m[e.student_id] || {}), [e.subject]: String(e.marks_obtained) }
    })
    setSheet(s); setSubjects(subs); setMarks(m)
  }

  const openSheet = async () => {
    try {
      const s = await call('/results/teacher/sheets', 'POST', { department: dept, semester: sem, exam_name: exam })
      load(s)
      setMsg(s.status === 'published' ? 'This result is already published. Change marks and press Publish to update.' : 'Draft open. Add subjects, type marks.')
    } catch (e) { setMsg(e.message) }
  }

  const addSubject = () => {
    const name = subName.trim()
    const max = Number(subMax)
    if (!name || !(max > 0)) return setMsg('Type subject name and total marks.')
    if (subjects.find((s) => s.name.toLowerCase() === name.toLowerCase())) return setMsg('Subject already added.')
    setSubjects([...subjects, { name, max }])
    setSubName(''); setMsg('')
  }
  const removeSubject = (name) => {
    setSubjects(subjects.filter((s) => s.name !== name))
    const m = {}
    Object.keys(marks).forEach((sid) => { const { [name]: _x, ...rest } = marks[sid]; m[sid] = rest })
    setMarks(m)
  }
  const setMark = (sid, sub, val) => setMarks({ ...marks, [sid]: { ...(marks[sid] || {}), [sub]: val } })

  // auto decide: every subject must be >= 35% of its max
  const grade = (sid) => {
    let total = 0, max = 0, kt = 0, filled = 0
    subjects.forEach((s) => {
      const v = marks[sid]?.[s.name]
      if (v === undefined || v === '') return
      const n = Number(v)
      filled++; total += n; max += s.max
      if (n < (s.max * PASS_PCT) / 100) kt++
    })
    const pct = max ? (total / max) * 100 : 0
    let status = '—'
    if (filled > 0 && filled < subjects.length) status = 'Incomplete'
    else if (filled > 0) status = kt ? 'KT' : 'PASS'
    return { total, max, kt, pct, status }
  }

  const save = async () => {
    const entries = []
    students.forEach((st) => {
      subjects.forEach((s) => {
        const v = marks[st.id]?.[s.name]
        if (v === undefined || v === '') return
        const n = Number(v)
        if (isNaN(n) || n < 0 || n > s.max) throw new Error(`${st.full_name}: ${s.name} must be 0 to ${s.max}`)
        entries.push({ student_id: st.id, subject: s.name, marks_obtained: n, max_marks: s.max, kt: n < (s.max * PASS_PCT) / 100 })
      })
    })
    const s = await call(`/results/teacher/sheets/${sheet.id}/entries`, 'PUT', { entries })
    setSheet(s)
  }
  const saveDraft = async () => {
    setBusy('Saving...')
    try { await save(); setMsg('✅ Draft saved.') } catch (e) { setMsg('❌ ' + e.message) }
    setBusy('')
  }
  const publish = async () => {
    setBusy('Publishing...')
    try {
      await save()
      const s = await call(`/results/teacher/sheets/${sheet.id}/publish`, 'POST')
      setSheet(s); setMsg('🎉 Published! Students can see it now.')
    } catch (e) { setMsg('❌ ' + e.message) }
    setBusy('')
  }

  const shown = students.filter((s) => (s.full_name + s.email).toLowerCase().includes(search.toLowerCase()))
  const all = students.map((s) => grade(s.id).status)
  const nPass = all.filter((x) => x === 'PASS').length
  const nKt = all.filter((x) => x === 'KT').length
  const nPending = all.length - nPass - nKt

  const chip = (st) => {
    const map = { PASS: ['#C6F432', '🎉 PASS'], KT: ['#FF9E9E', '📚 KT'], Incomplete: ['#FFE08A', 'Incomplete'], '—': ['#eee', '—'] }
    const [bg, label] = map[st]
    return <span style={{ background: bg, border: `2px solid ${INK}`, borderRadius: 999, padding: '3px 12px', fontWeight: 800, fontSize: 13 }}>{label}</span>
  }

  return (
    <DashboardLayout role="teacher">
      <div>
        <h1 style={{ fontFamily: 'Fredoka, sans-serif', color: INK }}>Result</h1>
        {msg && (
          <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 9999, maxWidth: 380, padding: '16px 22px', borderRadius: 16,
            background: msg.startsWith('❌') ? '#FF9E9E' : '#C6F432', border: `3px solid ${INK}`, boxShadow: `5px 5px 0 ${INK}`,
            fontWeight: 800, fontSize: 16, color: INK }}>{msg}</div>
        )}

        <div style={box}>
          <b>1. Pick exam</b>
          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <input style={input} placeholder="Department (e.g. BSc IT)" value={dept} onChange={(e) => setDept(e.target.value)} />
            <input style={input} placeholder="Semester (e.g. 4)" value={sem} onChange={(e) => setSem(e.target.value)} />
            <input style={input} placeholder="Exam name (e.g. Midterm)" value={exam} onChange={(e) => setExam(e.target.value)} />
            <button style={btn('#FFC83D')} onClick={openSheet}>Open</button>
          </div>
        </div>

        {sheet && (
          <>
            <div style={box}>
              <b>2. Subjects</b> <small>(pass = {PASS_PCT}% in every subject, else KT)</small>
              <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
                {subjects.map((s) => (
                  <span key={s.name} style={{ background: '#D4CCFF', border: `2px solid ${INK}`, borderRadius: 999, padding: '4px 12px', fontWeight: 700 }}>
                    {s.name} /{s.max} <span style={{ cursor: 'pointer', marginLeft: 6 }} onClick={() => removeSubject(s.name)}>✕</span>
                  </span>
                ))}
                {!subjects.length && <small>No subject yet. Add one below.</small>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input style={input} placeholder="Subject name" value={subName} onChange={(e) => setSubName(e.target.value)} />
                <input style={{ ...input, width: 90 }} type="number" placeholder="Total" value={subMax} onChange={(e) => setSubMax(e.target.value)} />
                <button style={btn('#27D3C3')} onClick={addSubject}>+ Add subject</button>
              </div>
            </div>

            <div style={box}>
              <b>3. Enter marks</b> <small>({sheet.status})</small>
              <div style={{ display: 'flex', gap: 14, margin: '12px 0', flexWrap: 'wrap', alignItems: 'center' }}>
                <input style={input} placeholder="Search student" value={search} onChange={(e) => setSearch(e.target.value)} />
                <span>🎉 Pass: <b>{nPass}</b></span>
                <span>📚 KT: <b>{nKt}</b></span>
                <span>⏳ Pending: <b>{nPending}</b></span>
              </div>

              {subjects.length === 0 ? <p>Add a subject first.</p> : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                    <thead>
                      <tr>
                        <th style={th}>Student</th>
                        {subjects.map((s) => <th key={s.name} style={th}>{s.name} <small>/{s.max}</small></th>)}
                        <th style={th}>Total</th>
                        <th style={th}>%</th>
                        <th style={th}>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((st) => {
                        const g = grade(st.id)
                        return (
                          <tr key={st.id}>
                            <td style={td}><b>{st.full_name}</b><br /><small>{st.email}</small></td>
                            {subjects.map((s) => {
                              const v = marks[st.id]?.[s.name] ?? ''
                              const n = Number(v)
                              const bad = v !== '' && (n < 0 || n > s.max)
                              const low = v !== '' && !bad && n < (s.max * PASS_PCT) / 100
                              return (
                                <td key={s.name} style={td}>
                                  <input type="number" value={v} onChange={(e) => setMark(st.id, s.name, e.target.value)}
                                    style={{ ...input, width: 70, background: bad ? '#ffd0d0' : low ? '#FFE3E3' : 'white', borderColor: bad ? '#c0392b' : INK }} />
                                </td>
                              )
                            })}
                            <td style={td}>{g.max ? `${g.total}/${g.max}` : '—'}</td>
                            <td style={td}>{g.max ? g.pct.toFixed(1) : '—'}</td>
                            <td style={td}>{chip(g.status)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button style={btn('#D4CCFF')} disabled={!!busy} onClick={saveDraft}>Save draft</button>
                <button style={btn('#C6F432')} disabled={!!busy} onClick={publish}>Publish</button>
                <span style={{ alignSelf: 'center', fontWeight: 800 }}>{busy || (sheet.status === 'published' ? '✅ Published' : '')}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
