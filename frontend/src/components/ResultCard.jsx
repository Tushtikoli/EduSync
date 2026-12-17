import { useEffect, useState } from 'react'

const INK = '#1B1340'
const CONFETTI = ['#FFC83D', '#27D3C3', '#FF9E9E', '#D4CCFF', '#C6F432']

const grade = (p) => (p >= 75 ? 'Distinction 🏆' : p >= 60 ? 'First Class ⭐' : p >= 50 ? 'Second Class 👍' : 'Pass ✅')

export default function ResultCard({ limit = 0 }) {
  const [list, setList] = useState(null)

  useEffect(() => {
    fetch((import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/results/me', {
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then(setList)
      .catch(() => setList([]))
  }, [])

  const wrap = { border: `2.5px solid ${INK}`, borderRadius: 22, boxShadow: `5px 5px 0 ${INK}`, padding: 22, position: 'relative', overflow: 'hidden', marginBottom: 20 }

  if (list === null) return null
  if (!list.length) {
    return (
      <div style={{ ...wrap, background: 'white' }}>
        <h3 style={{ margin: 0, fontFamily: 'Fredoka, sans-serif' }}>My Result</h3>
        <p style={{ marginBottom: 0 }}>No result yet 🎓 When your teacher publishes it, it shows here.</p>
      </div>
    )
  }

  return (
    <div>
      <style>{`
        @keyframes fall { 0% { transform: translateY(-20px) rotate(0); opacity: 1 } 100% { transform: translateY(260px) rotate(360deg); opacity: 0 } }
        @keyframes pop { 0% { transform: scale(.5); opacity: 0 } 70% { transform: scale(1.15) } 100% { transform: scale(1); opacity: 1 } }
      `}</style>
      {(limit ? [...list].reverse().slice(0, limit) : list).map((r, i) => {
        const pass = r.status === 'Pass'
        return (
          <div key={i} style={{ ...wrap, background: pass ? 'linear-gradient(135deg,#C6F432,#27D3C3)' : 'linear-gradient(135deg,#FFE08A,#FF9E9E)' }}>
            {pass && Array.from({ length: 22 }).map((_, k) => (
              <span key={k} style={{
                position: 'absolute', top: 0, left: `${(k * 4.6) % 100}%`, width: 9, height: 14, borderRadius: 2,
                background: CONFETTI[k % 5], animation: `fall ${2.4 + (k % 5) * 0.5}s ${(k % 7) * 0.25}s infinite`,
              }} />
            ))}
            <div style={{ position: 'relative' }}>
              <div style={{ fontWeight: 700 }}>{r.exam_name} · {r.department} · Sem {r.semester}</div>
              <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 34, color: INK, animation: 'pop .6s both' }}>
                {pass ? '🎉 You passed!' : '📚 Almost there!'}
              </div>
              <div style={{ fontSize: 42, fontWeight: 900, color: INK }}>{r.percentage}%</div>
              <div style={{ fontWeight: 700 }}>
                {r.total} / {r.max_total} marks {pass ? `· ${grade(r.percentage)}` : `· KT in ${r.kt_count} subject${r.kt_count > 1 ? 's' : ''}`}
              </div>
              {!pass && <div style={{ marginTop: 6 }}>Do not worry. Fix the red subjects in the next exam. You can do it 💪</div>}

              <div style={{ marginTop: 16, background: 'rgba(255,255,255,.85)', border: `2px solid ${INK}`, borderRadius: 14, padding: 12 }}>
                {r.subjects.map((s, k) => {
                  const p = s.max_marks ? (s.marks_obtained / s.max_marks) * 100 : 0
                  return (
                    <div key={k} style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>{s.subject}</span>
                        <span style={{ color: s.kt ? '#c0392b' : '#1a9b5a' }}>{s.marks_obtained}/{s.max_marks} {s.kt ? 'KT' : '✓'}</span>
                      </div>
                      <div style={{ height: 10, background: '#eee', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ width: `${p}%`, height: '100%', background: s.kt ? '#FF6B6B' : '#1a9b5a' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
