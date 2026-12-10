import { useState, useMemo } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const INK = '#1B1340'

const CLASSES = ['Data Structures', 'Web Technology', 'Database Management', 'Software Engineering', 'Python Programming']

const STUDENTS = [
  { roll: 1, name: 'Aarohi Patil' },   { roll: 2, name: 'Diya Mehta' },
  { roll: 3, name: 'Fatima Shaikh' },  { roll: 4, name: 'Isha Kulkarni' },
  { roll: 5, name: 'Kavya Nair' },     { roll: 6, name: 'Meera Joshi' },
  { roll: 7, name: 'Naina Desai' },    { roll: 8, name: 'Pooja Rane' },
  { roll: 9, name: 'Riya Sharma' },    { roll: 10, name: 'Sana Khan' },
  { roll: 11, name: 'Tushti Koli' },   { roll: 12, name: 'Zoya Ansari' },
]

const CHIPS = ['#FFC83D', '#27D3C3', '#FF9E9E', '#D4CCFF', '#C6F432']
const initials = (n) => n.split(' ').map((w) => w[0]).join('')

function Ring({ percent, size = 92, color }) {
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(27,19,64,0.12)" strokeWidth="11" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)}
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', color: INK }}>
        {percent}%
      </div>
    </div>
  )
}

const field = {
  padding: '12px 16px', borderRadius: 16, fontSize: '0.9rem', color: INK,
  border: '2.5px solid ' + INK, background: 'white', outline: 'none', fontFamily: 'inherit',
}

export default function TeacherAttendance() {
  const [subject, setSubject] = useState(CLASSES[0])
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [marks, setMarks] = useState(() => Object.fromEntries(STUDENTS.map((s) => [s.roll, true])))
  const [submitted, setSubmitted] = useState(false)

  const present = useMemo(() => Object.values(marks).filter(Boolean).length, [marks])
  const absent = STUDENTS.length - present
  const percent = Math.round((present / STUDENTS.length) * 100)

  const toggle = (roll) => { setSubmitted(false); setMarks((m) => ({ ...m, [roll]: !m[roll] })) }
  const setAll = (val) => { setSubmitted(false); setMarks(Object.fromEntries(STUDENTS.map((s) => [s.roll, val]))) }

  const submit = () => {
    // Later: api.post('/attendance/', { subject, date, marks })
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 3000)
  }

  const allBtn = {
    padding: '12px 20px', borderRadius: 999, fontWeight: 700, cursor: 'pointer',
    fontFamily: 'inherit', color: INK,
  }

  return (
    <DashboardLayout role="teacher">
      <style>{`
        .ta-row { transition: transform 0.2s ease; cursor: pointer; }
        .ta-row:hover { transform: translateX(6px); }
      `}</style>

      <div style={{ maxWidth: 920 }}>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Mark Attendance</h1>
        <p style={{ color: 'rgba(27,19,64,0.7)', margin: '0.25rem 0 1.25rem', fontWeight: 500 }}>
          Tap a student to switch present or absent.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} data-buddy="Pick the class first. Then the date."
            style={{ ...field, flex: 1, minWidth: 220 }}>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={field} />
          <button onClick={() => setAll(true)} data-buddy="Mark everyone present. Then tap the ones who are absent."
            style={{ ...allBtn, background: '#C6F432' }}>All present</button>
          <button onClick={() => setAll(false)} style={{ ...allBtn, background: '#FFC2BC' }}>All absent</button>
        </div>

        {/* SUMMARY */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 18, marginBottom: 24 }}>
          <div className="card pop" data-buddy={present + ' students present right now.'}
            style={{ background: '#E4FA9C', borderRadius: 28, padding: 20 }}>
            <span style={{ background: '#C6F432', border: '2px solid ' + INK, borderRadius: 999, padding: '3px 12px', fontSize: '0.7rem', fontWeight: 800 }}>PRESENT</span>
            <p style={{ margin: '12px 0 0', fontSize: '2.6rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif', lineHeight: 1 }}>{present}</p>
          </div>
          <div className="card pop" data-buddy={absent + ' students absent right now.'}
            style={{ animationDelay: '90ms', background: '#FFC2BC', borderRadius: 28, padding: 20 }}>
            <span style={{ background: '#FF6B6B', color: '#FFF9EE', border: '2px solid ' + INK, borderRadius: 999, padding: '3px 12px', fontSize: '0.7rem', fontWeight: 800 }}>ABSENT</span>
            <p style={{ margin: '12px 0 0', fontSize: '2.6rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif', lineHeight: 1 }}>{absent}</p>
          </div>
          <div className="card pop" data-buddy={'Class rate is ' + percent + '%.'}
            style={{ animationDelay: '180ms', background: '#A8F0E8', borderRadius: 28, padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <span style={{ background: '#27D3C3', border: '2px solid ' + INK, borderRadius: 999, padding: '3px 12px', fontSize: '0.7rem', fontWeight: 800 }}>RATE</span>
              <p style={{ margin: '12px 0 0', fontWeight: 600, fontSize: '0.85rem' }}>{subject}</p>
            </div>
            <Ring percent={percent} color="#6C4DFF" />
          </div>
        </div>

        {/* STUDENT LIST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {STUDENTS.map((s, i) => {
            const on = marks[s.roll]
            return (
              <div key={s.roll} className="ta-row pop" onClick={() => toggle(s.roll)}
                data-buddy={s.name + ' is ' + (on ? 'present' : 'absent') + '. Tap to switch.'}
                style={{ animationDelay: i * 40 + 'ms', display: 'flex', alignItems: 'center', gap: 14, padding: '10px 16px', borderRadius: 20, background: on ? '#E4FA9C' : '#FFC2BC', boxShadow: '3px 3px 0 ' + INK }}>
                <span style={{ width: 28, fontWeight: 800, fontSize: '0.85rem', color: 'rgba(27,19,64,0.6)' }}>{s.roll}</span>
                <span style={{ width: 38, height: 38, borderRadius: 13, background: CHIPS[i % CHIPS.length], border: '2px solid ' + INK, fontWeight: 800, fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {initials(s.name)}
                </span>
                <span style={{ flex: 1, fontWeight: 700 }}>{s.name}</span>
                <span style={{ padding: '4px 14px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 800, border: '2px solid ' + INK, background: on ? '#C6F432' : '#FF6B6B', color: on ? INK : '#FFF9EE' }}>
                  {on ? 'PRESENT' : 'ABSENT'}
                </span>
              </div>
            )
          })}
        </div>

        <button onClick={submit} data-buddy="Check the numbers, then submit. For now it saves on screen only. Backend comes later."
          style={{ width: '100%', margin: '24px 0 40px', padding: 16, borderRadius: 999, background: '#111', color: 'white', fontSize: '1rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
          Submit Attendance
        </button>
      </div>

      {submitted && (
        <div className="pop" style={{ position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)', background: INK, color: '#FFF9EE', padding: '14px 26px', borderRadius: 18, fontWeight: 700, fontSize: '0.9rem', zIndex: 50 }}>
          Saved: {subject}, {present} present, {absent} absent
        </div>
      )}
    </DashboardLayout>
  )
}