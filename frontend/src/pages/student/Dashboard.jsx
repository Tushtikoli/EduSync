import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../layouts/DashboardLayout'
import { Icon } from '../../components/Icons'
import ResultCard from '../../components/ResultCard'

const INK = '#1B1340'
const NAME = localStorage.getItem('full_name') || 'Student'
const FIRST = NAME.split(' ')[0]
const hour = new Date().getHours()
const GREET = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
const TODAY = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const OVERVIEW = [
  { label: 'Classes Today', value: 4, suffix: '', percent: 60, bg: '#FFE08A', color: '#FFC83D', icon: Icon.book, tip: '4 classes today. 2 done soon. Check Timetable for rooms.' },
  { label: 'Assignments Due', value: 3, suffix: '', percent: 40, bg: '#FFC2BC', color: '#FF6B6B', icon: Icon.exam, tip: '3 assignments waiting. Do the nearest deadline first.' },
  { label: 'Attendance', value: 78, suffix: '%', percent: 78, bg: '#A8F0E8', color: '#27D3C3', icon: Icon.clock, tip: '78% now. Most colleges want 75% to sit exams. Keep going.' },
  { label: 'Online Lectures', value: 2, suffix: '', percent: 50, bg: '#E4FA9C', color: '#8FBF00', icon: Icon.video, tip: '2 live classes coming. Open Online Lectures to join.' },
]

const WEEK = [['Mon', 70], ['Tue', 40], ['Wed', 85], ['Thu', 60], ['Fri', 90]]
const WEEK_COLORS = ['#FF6B6B', '#FFC83D', '#6C4DFF', '#27D3C3', '#C6F432']

const STREAK = [['M', true], ['T', true], ['W', true], ['T', true], ['F', false]]

const EXAMS = [
  { sub: 'Data Structures', date: '18 Dec', days: 9, prep: 70, color: '#6C4DFF', bg: '#D4CCFF' },
  { sub: 'DBMS', date: '21 Dec', days: 12, prep: 45, color: '#FF6B6B', bg: '#FFC2BC' },
  { sub: 'Operating Systems', date: '24 Dec', days: 15, prep: 25, color: '#27D3C3', bg: '#A8F0E8' },
]

const EVENTS = [
  { title: 'Campus Hackathon', when: '13 Dec 2026 · Main Auditorium', icon: Icon.laptop, color: '#6C4DFF', bg: '#D4CCFF', tip: 'Hackathon in 4 days. Form a team of 3 or 4.' },
  { title: 'Guest Lecture: AI in Industry', when: '15 Dec 2026 · Seminar Hall', icon: Icon.lecture, color: '#FF6B6B', bg: '#FFC2BC', tip: 'Guest speaker from industry. Good chance to ask about jobs.' },
  { title: 'Annual Sports Meet', when: '20 Dec 2026 · College Ground', icon: Icon.trophy, color: '#27D3C3', bg: '#A8F0E8', tip: 'Sports Meet on 20 Dec. Join a team or come cheer.' },
]

function useCount(to, ms = 900) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf, start
    const step = (t) => {
      if (!start) start = t
      const k = Math.min((t - start) / ms, 1)
      setN(Math.round(to * k))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return n
}

function Count({ to, suffix = '' }) {
  const n = useCount(to)
  return <>{n}{suffix}</>
}

function Ring({ percent, size = 84, color, children }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 150)
    return () => clearTimeout(t)
  }, [])
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(27,19,64,0.12)" strokeWidth="11" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={on ? c * (1 - percent / 100) : c}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.2, 0.8, 0.2, 1)' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', color: INK }}>
        {children}
      </div>
    </div>
  )
}

function Rocket() {
  return (
    <svg className="float-a" width="170" height="170" viewBox="0 0 120 120">
      <path d="M60 8c18 14 26 38 20 66H40C34 46 42 22 60 8z" fill="#FFF9EE" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="60" cy="42" r="10" fill="#27D3C3" stroke={INK} strokeWidth="3.5" />
      <path d="M40 60L24 84l20-6zM80 60l16 24-20-6z" fill="#FF6B6B" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path className="sync-flame" d="M48 78c4 14 8 22 12 28 4-6 8-14 12-28z" fill="#FFC83D" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  )
}

const title = { margin: '30px 0 14px', fontSize: '1.45rem', fontWeight: 700 }

export default function Dashboard() {
  const [going, setGoing] = useState({})
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 200)
    return () => clearTimeout(t)
  }, [])

  return (
    <DashboardLayout role="student">
      {/* HERO */}
      <div className="card-still pop" data-buddy="Me Sync, campus buddy. Hover any card. Me tell you things."
        style={{ background: '#6C4DFF', borderRadius: 36, padding: '30px 38px', color: '#FFF9EE', position: 'relative', overflow: 'hidden', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <span className="float-b" style={{ position: 'absolute', right: 230, top: -26, width: 90, height: 90, borderRadius: '50%', background: '#FFC83D', border: '2.5px solid ' + INK }} />
        <span className="spin-slow" style={{ position: 'absolute', right: 90, bottom: -22, width: 70, height: 70, borderRadius: 18, background: '#C6F432', border: '2.5px solid ' + INK }} />
        <span className="float-a" style={{ position: 'absolute', left: '46%', bottom: 18, width: 26, height: 26, borderRadius: '50%', background: '#FF6B6B', border: '2.5px solid ' + INK }} />
        <div style={{ position: 'relative' }}>
          <span style={{ background: '#C6F432', color: INK, border: '2.5px solid ' + INK, padding: '5px 16px', borderRadius: 999, fontWeight: 800, fontSize: '0.75rem', letterSpacing: '0.06em' }}>
            SMART CAMPUS OS
          </span>
          <h1 style={{ color: '#FFF9EE', fontSize: '2.8rem', margin: '16px 0 4px' }}>{GREET}, {FIRST}!</h1>
          <p style={{ margin: 0, fontWeight: 500, opacity: 0.9 }}>{TODAY}</p>
        </div>
        <div style={{ position: 'relative', marginRight: 24 }}><Rocket /></div>
      </div>

      {/* OVERVIEW */}
      <h2 style={title}>Overview</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 18 }}>
        {OVERVIEW.map((o, i) => (
          <div key={o.label} className="card pop" data-buddy={o.tip}
            style={{ animationDelay: i * 90 + 'ms', background: o.bg, borderRadius: 28, padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', right: -26, bottom: -26, width: 96, height: 96, borderRadius: '50%', background: 'rgba(255,255,255,0.5)' }} />
            <div style={{ position: 'relative' }}>
              <span className="wiggle" style={{ width: 42, height: 42, borderRadius: 14, background: INK, color: '#FFF9EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <o.icon width={22} height={22} />
              </span>
              <p style={{ margin: '12px 0 2px', fontSize: '0.8rem', fontWeight: 600, color: 'rgba(27,19,64,0.7)' }}>{o.label}</p>
              <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif' }}><Count to={o.value} suffix={o.suffix} /></p>
            </div>
            <div style={{ position: 'relative' }}><Ring percent={o.percent} color={o.color}>{o.percent}%</Ring></div>
          </div>
        ))}
      </div>

      {/* MY RESULT */}
      <div style={{ marginTop: 30 }}><ResultCard /></div>

      {/* WEEK + STREAK */}
      <h2 style={title}>This Week</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        <div className="card pop" data-buddy="Taller bar = more class hours that day. Friday is your busiest." style={{ background: '#FFE08A', borderRadius: 28, padding: 22, display: 'flex', gap: 14, alignItems: 'flex-end' }}>
          {WEEK.map(([d, v], i) => (
            <div key={d} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ height: 150, background: 'rgba(255,255,255,0.7)', border: '2px solid ' + INK, borderRadius: 16, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: on ? v + '%' : '0%', background: WEEK_COLORS[i], borderTop: '2px solid ' + INK, borderRadius: '10px 10px 0 0', transition: 'height 1s cubic-bezier(0.2, 0.8, 0.2, 1) ' + i * 100 + 'ms' }} />
              </div>
              <p style={{ margin: '8px 0 0', fontWeight: 700, fontSize: '0.8rem' }}>{d}</p>
            </div>
          ))}
        </div>

        <div className="card pop" data-buddy="4 days in a row! Come back tomorrow, keep the streak alive." style={{ animationDelay: '120ms', background: '#D4CCFF', borderRadius: 28, padding: 22 }}>
          <h3 style={{ margin: 0 }}>Study Streak</h3>
          <p style={{ margin: '4px 0 18px', fontWeight: 600, color: 'rgba(27,19,64,0.7)' }}>4 days in a row. Nice!</p>
          <div style={{ display: 'flex', gap: 12 }}>
            {STREAK.map(([d, done], i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <div className={done ? 'wiggle' : ''} style={{ width: 46, height: 46, borderRadius: '50%', border: '2.5px solid ' + INK, background: done ? '#C6F432' : '#FFF9EE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                  {done ? 'OK' : ''}
                </div>
                <p style={{ margin: '6px 0 0', fontWeight: 700, fontSize: '0.8rem' }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* EXAMS */}
      <h2 style={title}>Upcoming Exams</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 18 }}>
        {EXAMS.map((e, i) => (
          <div key={e.sub} className="card pop"
            data-buddy={e.sub + ' exam in ' + e.days + ' days. Prep ' + e.prep + '%. ' + (e.prep < 50 ? 'Start now, small steps.' : 'Good pace. Keep it up.')}
            style={{ animationDelay: i * 90 + 'ms', background: e.bg, borderRadius: 28, padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 70, height: 70, borderRadius: 20, background: e.color, border: '2.5px solid ' + INK, color: '#FFF9EE', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: 'rotate(-6deg)', boxShadow: '3px 3px 0 ' + INK, flexShrink: 0 }}>
                <b style={{ fontSize: '1.7rem', fontFamily: 'Fredoka, sans-serif', lineHeight: 1 }}>{e.days}</b>
                <span style={{ fontSize: '0.6rem', fontWeight: 800, letterSpacing: '0.1em' }}>DAYS</span>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{e.sub}</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', fontWeight: 600, color: 'rgba(27,19,64,0.7)' }}>{e.date}</p>
              </div>
            </div>
            <p style={{ margin: '16px 0 6px', fontSize: '0.75rem', fontWeight: 700 }}>PREP {e.prep}%</p>
            <div style={{ height: 14, borderRadius: 999, border: '2px solid ' + INK, background: 'rgba(255,255,255,0.7)', overflow: 'hidden' }}>
              <div className="stripes" style={{ height: '100%', width: on ? e.prep + '%' : '0%', background: e.color, transition: 'width 1.1s cubic-bezier(0.2, 0.8, 0.2, 1)' }} />
            </div>
          </div>
        ))}
      </div>

      {/* EVENTS */}
      <h2 style={title}>Upcoming Events</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        {EVENTS.map((ev, i) => (
          <div key={ev.title} className="card pop" data-buddy={ev.tip}
            style={{ animationDelay: i * 90 + 'ms', background: ev.bg, borderRadius: 28, padding: 20 }}>
            <span className="wiggle" style={{ width: 54, height: 54, borderRadius: 18, background: ev.color, border: '2.5px solid ' + INK, color: '#FFF9EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ev.icon width={28} height={28} />
            </span>
            <h3 style={{ margin: '14px 0 4px' }}>{ev.title}</h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.85rem', fontWeight: 500, color: 'rgba(27,19,64,0.7)' }}>{ev.when}</p>
            <button
              onClick={() => setGoing((g) => ({ ...g, [ev.title]: !g[ev.title] }))}
              style={{ padding: '10px 28px', borderRadius: 999, border: '2.5px solid ' + INK, background: going[ev.title] ? '#C6F432' : '#111', color: going[ev.title] ? INK : 'white', fontWeight: 700, cursor: 'pointer' }}
            >
              {going[ev.title] ? 'Going!' : 'RSVP'}
            </button>
          </div>
        ))}
      </div>

      {/* QUICK LINKS */}
      <h2 style={title}>Quick Links</h2>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', paddingBottom: 40 }}>
        {[
          ['Mark Face Attendance', '/student/face-attendance', '#C6F432', INK, 'Camera on, face in frame, done.'],
          ['My Digital ID', '/student/id', '#FFC83D', INK, 'Show this at the gate.'],
          ['Online Lectures', '/student/online-lectures', '#111', 'white', 'See your live classes.'],
        ].map(([label, to, bg, fg, tip]) => (
          <Link key={to} to={to} data-buddy={tip} className="card"
            style={{ padding: '12px 28px', borderRadius: 999, background: bg, color: fg, fontWeight: 700, textDecoration: 'none' }}>
            {label}
          </Link>
        ))}
      </div>
    </DashboardLayout>
  )
}