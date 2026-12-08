import { useState, useMemo } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const CLASSES = ['Data Structures', 'Web Technology', 'Database Management', 'Software Engineering', 'Python Programming']

const STUDENTS = [
  { roll: 1, name: 'Aarohi Patil' },   { roll: 2, name: 'Diya Mehta' },
  { roll: 3, name: 'Fatima Shaikh' },  { roll: 4, name: 'Isha Kulkarni' },
  { roll: 5, name: 'Kavya Nair' },     { roll: 6, name: 'Meera Joshi' },
  { roll: 7, name: 'Naina Desai' },    { roll: 8, name: 'Pooja Rane' },
  { roll: 9, name: 'Riya Sharma' },    { roll: 10, name: 'Sana Khan' },
  { roll: 11, name: 'Tushti Koli' },   { roll: 12, name: 'Zoya Ansari' },
]

export default function TeacherAttendance() {
  const [subject, setSubject] = useState(CLASSES[0])
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [marks, setMarks] = useState(() => Object.fromEntries(STUDENTS.map(s => [s.roll, true])))
  const [submitted, setSubmitted] = useState(false)

  const present = useMemo(() => Object.values(marks).filter(Boolean).length, [marks])
  const absent = STUDENTS.length - present
  const percent = Math.round((present / STUDENTS.length) * 100)

  const toggle = (roll) => { setSubmitted(false); setMarks(m => ({ ...m, [roll]: !m[roll] })) }
  const setAll = (val) => { setSubmitted(false); setMarks(Object.fromEntries(STUDENTS.map(s => [s.roll, val]))) }

  const submit = () => {
    // Later: api.post('/attendance/', { subject, date, marks })
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 3000)
  }

  const input = {
    padding: '0.7rem 1rem', borderRadius: '14px', fontSize: '0.875rem', color: '#1a1a2e',
    border: '1px solid rgba(176,196,222,0.7)', background: 'rgba(255,255,255,0.85)', outline: 'none',
  }

  return (
    <DashboardLayout role="teacher">
      <style>{`
        @keyframes ta-up { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        @keyframes ta-pop { 0%{transform:scale(0.6);opacity:0} 70%{transform:scale(1.06)} 100%{transform:scale(1);opacity:1} }
        .ta-row { transition: all 0.25s ease; cursor: pointer; }
        .ta-row:hover { transform: translateX(6px); }
        .ta-btn { transition: all 0.2s ease; }
        .ta-btn:hover { transform: translateY(-2px) scale(1.03); }
      `}</style>

      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1.5rem', animation: 'ta-up 0.5s ease both' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e', letterSpacing: '-0.02em' }}>
            Mark Attendance ✅
          </h1>
          <p style={{ color: '#8898aa', marginTop: '0.25rem' }}>Tap a student to switch present or absent</p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem', animation: 'ta-up 0.5s ease 0.1s both' }}>
          <select value={subject} onChange={e => setSubject(e.target.value)} style={{ ...input, flex: 1, minWidth: '220px' }}>
            {CLASSES.map(c => <option key={c}>{c}</option>)}
          </select>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} style={input} />
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #ff8c69, #ffb347, #9b8ec4)',
          borderRadius: '24px', padding: '1.5rem 2rem', marginBottom: '1.25rem',
          display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap',
          boxShadow: '0 8px 30px rgba(255,140,105,0.3)', color: 'white',
          animation: 'ta-up 0.5s ease 0.15s both',
        }}>
          {[['Present', present], ['Absent', absent], ['Rate', `${percent}%`]].map(([l, v]) => (
            <div key={l}>
              <p style={{ fontSize: '2rem', fontWeight: 900, lineHeight: 1 }}>{v}</p>
              <p style={{ fontSize: '0.75rem', opacity: 0.9, fontWeight: 600 }}>{l}</p>
            </div>
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
            <button className="ta-btn" onClick={() => setAll(true)} style={{
              padding: '0.5rem 1rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.6)',
              background: 'rgba(255,255,255,0.25)', color: 'white', fontWeight: 700, cursor: 'pointer',
            }}>All present</button>
            <button className="ta-btn" onClick={() => setAll(false)} style={{
              padding: '0.5rem 1rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.6)',
              background: 'rgba(255,255,255,0.25)', color: 'white', fontWeight: 700, cursor: 'pointer',
            }}>All absent</button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {STUDENTS.map((s, i) => {
            const on = marks[s.roll]
            const color = on ? '#4cc9a0' : '#ff6b6b'
            return (
              <div key={s.roll} className="ta-row" onClick={() => toggle(s.roll)} style={{
                display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.85rem 1.25rem',
                borderRadius: '18px', background: 'rgba(255,255,255,0.78)',
                border: `1px solid ${color}40`, borderLeft: `5px solid ${color}`,
                boxShadow: '0 4px 14px rgba(176,196,222,0.2)',
                animation: `ta-up 0.4s ease ${i * 0.04}s both`,
              }}>
                <span style={{ width: '34px', fontWeight: 800, color: '#8898aa', fontSize: '0.85rem' }}>{s.roll}</span>
                <span style={{ flex: 1, fontWeight: 700, color: '#1a1a2e' }}>{s.name}</span>
                <span style={{
                  padding: '0.3rem 0.9rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800,
                  color, background: `${color}18`, border: `1px solid ${color}40`,
                }}>
                  {on ? '✓ Present' : '✗ Absent'}
                </span>
              </div>
            )
          })}
        </div>

        <button className="ta-btn" onClick={submit} style={{
          width: '100%', marginTop: '1.5rem', padding: '1rem', borderRadius: '16px', border: 'none',
          background: 'linear-gradient(135deg, #ff8c69, #ffb347)', color: 'white',
          fontSize: '1rem', fontWeight: 900, cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(255,140,105,0.4)',
        }}>
          Submit Attendance
        </button>
      </div>

      {submitted && (
        <div style={{
          position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
          background: '#1a1a2e', color: 'white', padding: '0.9rem 1.6rem', borderRadius: '14px',
          fontWeight: 700, fontSize: '0.875rem', boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          animation: 'ta-pop 0.4s ease both', zIndex: 50,
        }}>
          🎉 Saved: {subject}, {present} present, {absent} absent
        </div>
      )}
    </DashboardLayout>
  )
}