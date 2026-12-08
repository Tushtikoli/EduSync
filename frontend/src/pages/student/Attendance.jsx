import { useState } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const attendanceData = [
  { subject: 'Data Structures', conducted: 40, attended: 34, teacher: 'Prof. Sharma' },
  { subject: 'Web Technology', conducted: 38, attended: 27, teacher: 'Prof. Mehta' },
  { subject: 'Database Management', conducted: 42, attended: 38, teacher: 'Prof. Joshi' },
  { subject: 'Software Engineering', conducted: 35, attended: 23, teacher: 'Prof. Khan' },
  { subject: 'Python Programming', conducted: 30, attended: 26, teacher: 'Prof. Verma' },
  { subject: 'Computer Networks', conducted: 36, attended: 29, teacher: 'Prof. Singh' },
]

export default function StudentAttendance() {
  const [animated, setAnimated] = useState(true)

  const totalConducted = attendanceData.reduce((sum, s) => sum + s.conducted, 0)
  const totalAttended = attendanceData.reduce((sum, s) => sum + s.attended, 0)
  const overallPercent = Math.round((totalAttended / totalConducted) * 100)

  const getLecturesNeeded = (conducted, attended) => {
    const current = (attended / conducted) * 100
    if (current >= 75) return { needed: 0, canMiss: Math.floor(attended - 0.75 * conducted), status: 'safe' }
    const needed = Math.ceil((0.75 * conducted - attended) / 0.25)
    return { needed, canMiss: 0, status: needed <= 5 ? 'warning' : 'danger' }
  }

  const getColor = (percent) => {
    if (percent >= 75) return '#ff8c69'
    if (percent >= 60) return '#ffb347'
    return '#ff6b6b'
  }

  return (
    <DashboardLayout role="student">
      <style>{`
        @keyframes slide-up { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fill-bar { from { width: 0%; } to { width: var(--target); } }
        .subject-card { transition: all 0.3s ease !important; }
        .subject-card:hover { transform: translateY(-4px) !important; box-shadow: 0 8px 25px rgba(176,196,222,0.4) !important; }
      `}</style>

      <div style={{maxWidth: '1000px', margin: '0 auto'}}>
        <div style={{marginBottom: '2rem', animation: 'slide-up 0.5s ease'}}>
          <h1 style={{fontSize: '1.75rem', fontWeight: '800', color: '#1a1a2e', letterSpacing: '-0.02em'}}>
            Attendance 📊
          </h1>
          <p style={{color: '#8898aa', marginTop: '0.25rem'}}>Track your attendance and stay above 75%</p>
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #ff8c69, #ffb347, #9b8ec4)',
          borderRadius: '24px', padding: '2rem',
          marginBottom: '2rem', position: 'relative', overflow: 'hidden',
          boxShadow: '0 8px 30px rgba(255,140,105,0.3)',
          animation: 'slide-up 0.5s ease 0.1s both',
        }}>
          <div style={{
            position: 'absolute', top: '-40px', right: '-40px',
            width: '180px', height: '180px', borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)',
          }} />
          <div style={{display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap'}}>
            <div style={{position: 'relative'}}>
              <svg width="120" height="120" style={{transform: 'rotate(-90deg)', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.2))'}}>
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="10" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="white"
                  strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 50}
                  strokeDashoffset={2 * Math.PI * 50 * (1 - overallPercent / 100)}
                  style={{transition: 'stroke-dashoffset 1.5s ease'}}
                />
              </svg>
              <div style={{
                position: 'absolute', top: '50%', left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
              }}>
                <p style={{fontSize: '1.5rem', fontWeight: '900', color: 'white', lineHeight: 1}}>{overallPercent}%</p>
                <p style={{fontSize: '0.65rem', color: 'rgba(255,255,255,0.8)'}}>Overall</p>
              </div>
            </div>
            <div style={{color: 'white'}}>
              <h2 style={{fontSize: '1.5rem', fontWeight: '900', marginBottom: '0.5rem'}}>
                {overallPercent >= 75 ? '✅ You are Safe!' : '⚠️ Attendance Low!'}
              </h2>
              <p style={{opacity: 0.9, marginBottom: '0.75rem'}}>
                {totalAttended} attended out of {totalConducted} lectures
              </p>
              <div style={{display: 'flex', gap: '1rem', flexWrap: 'wrap'}}>
                {[
                  { label: 'Conducted', value: totalConducted },
                  { label: 'Attended', value: totalAttended },
                  { label: 'Missed', value: totalConducted - totalAttended },
                ].map((item, i) => (
                  <div key={i} style={{
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: '12px', padding: '0.5rem 1rem',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.3)',
                  }}>
                    <p style={{fontSize: '1.25rem', fontWeight: '900'}}>{item.value}</p>
                    <p style={{fontSize: '0.7rem', opacity: 0.85}}>{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: '1rem', animation: 'slide-up 0.5s ease 0.2s both'}}>
          {attendanceData.map((subject, i) => {
            const percent = Math.round((subject.attended / subject.conducted) * 100)
            const { needed, canMiss, status } = getLecturesNeeded(subject.conducted, subject.attended)
            const color = getColor(percent)
            const circumference = 2 * Math.PI * 24

            return (
              <div key={i} className="subject-card" style={{
                background: 'rgba(255,255,255,0.75)',
                backdropFilter: 'blur(20px)',
                borderRadius: '20px', padding: '1.25rem 1.5rem',
                border: '1px solid rgba(255,255,255,0.9)',
                boxShadow: '0 4px 15px rgba(176,196,222,0.2)',
                display: 'flex', alignItems: 'center', gap: '1.5rem',
                animation: `slide-up 0.4s ease ${i * 0.08}s both`,
              }}>
                <div style={{position: 'relative', flexShrink: 0}}>
                  <svg width="60" height="60" style={{transform: 'rotate(-90deg)'}}>
                    <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(176,196,222,0.3)" strokeWidth="6" />
                    <circle cx="30" cy="30" r="24" fill="none" stroke={color}
                      strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - percent / 100)}
                      style={{transition: 'stroke-dashoffset 1s ease'}}
                    />
                  </svg>
                  <div style={{
                    position: 'absolute', top: '50%', left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center',
                  }}>
                    <p style={{fontSize: '0.75rem', fontWeight: '900', color, lineHeight: 1}}>{percent}%</p>
                  </div>
                </div>

                <div style={{flex: 1}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem'}}>
                    <div>
                      <p style={{fontWeight: '700', fontSize: '1rem', color: '#1a1a2e'}}>{subject.subject}</p>
                      <p style={{fontSize: '0.75rem', color: '#8898aa'}}>{subject.teacher} · {subject.attended}/{subject.conducted} classes</p>
                    </div>
                    <span style={{
                      fontSize: '0.75rem', fontWeight: '700',
                      color: status === 'safe' ? '#ff8c69' : status === 'warning' ? '#ffb347' : '#ff6b6b',
                      background: status === 'safe' ? '#fff5f0' : status === 'warning' ? '#fff8f0' : '#fff0f0',
                      padding: '0.3rem 0.75rem', borderRadius: '999px',
                      border: `1px solid ${status === 'safe' ? '#ffddd0' : status === 'warning' ? '#ffe8c0' : '#ffd0d0'}`,
                    }}>
                      {status === 'safe'
                        ? canMiss > 0 ? `Can miss ${canMiss} more` : '✅ Safe'
                        : `Need ${needed} more classes`}
                    </span>
                  </div>
                  <div style={{background: 'rgba(176,196,222,0.2)', borderRadius: '999px', height: '6px', overflow: 'hidden'}}>
                    <div style={{
                      width: `${percent}%`, height: '100%',
                      background: `linear-gradient(90deg, ${color}, ${color}80)`,
                      borderRadius: '999px',
                      boxShadow: `0 2px 6px ${color}50`,
                      transition: 'width 1s ease',
                    }} />
                  </div>
                  {percent < 75 && (
                    <p style={{fontSize: '0.7rem', color: '#ff6b6b', marginTop: '0.4rem', fontWeight: '600'}}>
                      ⚠️ Attend next {needed} classes to reach 75%
                    </p>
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