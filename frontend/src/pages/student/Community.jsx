import { useState } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const GRAD = 'linear-gradient(135deg, #ff8c69, #ffb347)'
const CARD = { background: 'rgba(255,255,255,0.85)', borderRadius: '20px', padding: '1.25rem', boxShadow: '0 4px 14px rgba(176,196,222,0.25)' }

const ME = (localStorage.getItem('full_name') || 'You')

const START_POSTS = [
  { id: 1, author: 'Prof. Sharma', role: 'Teacher', time: '2h ago', text: 'Mid-sem notes for Data Structures are in Study Material. Revise trees and graphs.', likes: 12, liked: false, comments: 3 },
  { id: 2, author: 'Aarohi Patil', role: 'Student', time: '5h ago', text: 'Anyone want to form a study group for DBMS this weekend?', likes: 7, liked: false, comments: 5 },
  { id: 3, author: 'Coding Club', role: 'Club', time: '1d ago', text: 'Hackathon registrations are open. Teams of 3 to 4.', likes: 21, liked: false, comments: 8 },
]

const START_EVENTS = [
  { id: 1, title: 'Campus Hackathon', date: '13 Dec 2026', time: '9:00 AM', place: 'Main Auditorium', going: 48, rsvp: false },
  { id: 2, title: 'Guest Lecture: AI in Industry', date: '15 Dec 2026', time: '11:00 AM', place: 'Seminar Hall', going: 32, rsvp: false },
  { id: 3, title: 'Annual Sports Meet', date: '20 Dec 2026', time: '8:00 AM', place: 'College Ground', going: 76, rsvp: false },
  { id: 4, title: 'Blood Donation Drive', date: '22 Dec 2026', time: '10:00 AM', place: 'Health Centre', going: 19, rsvp: false },
]

export default function Community() {
  const [tab, setTab] = useState('feed')
  const [posts, setPosts] = useState(START_POSTS)
  const [events, setEvents] = useState(START_EVENTS)
  const [draft, setDraft] = useState('')

  const addPost = () => {
    const t = draft.trim()
    if (!t) return
    setPosts(p => [{ id: Date.now(), author: ME, role: 'Student', time: 'Just now', text: t, likes: 0, liked: false, comments: 0 }, ...p])
    setDraft('')
  }

  const toggleLike = (id) => setPosts(p => p.map(x =>
    x.id === id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x
  ))

  const toggleRsvp = (id) => setEvents(e => e.map(x =>
    x.id === id ? { ...x, rsvp: !x.rsvp, going: x.going + (x.rsvp ? -1 : 1) } : x
  ))

  const tabBtn = (key, label) => (
    <button onClick={() => setTab(key)} style={{
      padding: '0.6rem 1.4rem', borderRadius: '999px', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem',
      background: tab === key ? GRAD : 'rgba(255,255,255,0.8)', color: tab === key ? 'white' : '#8898aa',
    }}>{label}</button>
  )

  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e', margin: 0 }}>Community</h1>
        <p style={{ color: '#8898aa', margin: '0.25rem 0 1rem' }}>Posts and events from your campus.</p>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          {tabBtn('feed', 'Feed')}
          {tabBtn('events', 'Events')}
        </div>

        {tab === 'feed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={CARD}>
              <textarea
                value={draft} onChange={e => setDraft(e.target.value)}
                placeholder="Share something with campus..."
                rows={3}
                style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem', borderRadius: '14px', border: '1px solid rgba(176,196,222,0.7)', outline: 'none', fontSize: '0.9rem', color: '#1a1a2e', resize: 'none', fontFamily: 'inherit' }}
              />
              <div style={{ textAlign: 'right', marginTop: '0.6rem' }}>
                <button onClick={addPost} style={{ padding: '0.6rem 1.4rem', borderRadius: '12px', border: 'none', cursor: 'pointer', color: 'white', fontWeight: 800, background: GRAD }}>
                  Post
                </button>
              </div>
            </div>

            {posts.map(p => (
              <div key={p.id} style={CARD}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: GRAD, color: 'white', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {p.author[0]}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e', fontSize: '0.9rem' }}>{p.author}</p>
                    <p style={{ margin: 0, color: '#8898aa', fontSize: '0.75rem' }}>{p.role} · {p.time}</p>
                  </div>
                </div>
                <p style={{ margin: '0 0 0.9rem', color: '#1a1a2e', fontSize: '0.95rem', lineHeight: 1.5 }}>{p.text}</p>
                <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.85rem', fontWeight: 700 }}>
                  <span onClick={() => toggleLike(p.id)} style={{ cursor: 'pointer', color: p.liked ? '#ff6b6b' : '#8898aa' }}>
                    {p.liked ? '♥' : '♡'} {p.likes}
                  </span>
                  <span style={{ color: '#8898aa' }}>💬 {p.comments}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'events' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {events.map(ev => (
              <div key={ev.id} style={{ ...CARD, display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ width: 64, textAlign: 'center', padding: '0.5rem 0', borderRadius: '14px', background: GRAD, color: 'white', fontWeight: 800 }}>
                  <div style={{ fontSize: '1.4rem', lineHeight: 1 }}>{ev.date.split(' ')[0]}</div>
                  <div style={{ fontSize: '0.75rem' }}>{ev.date.split(' ')[1]}</div>
                </div>
                <div style={{ flex: 1, minWidth: '180px' }}>
                  <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e' }}>{ev.title}</p>
                  <p style={{ margin: '0.2rem 0 0', color: '#8898aa', fontSize: '0.8rem' }}>{ev.time} · {ev.place}</p>
                  <p style={{ margin: '0.2rem 0 0', color: '#8898aa', fontSize: '0.8rem' }}>{ev.going} going</p>
                </div>
                <button onClick={() => toggleRsvp(ev.id)} style={{
                  padding: '0.6rem 1.3rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 800,
                  border: ev.rsvp ? '1px solid #4cc9a0' : 'none',
                  background: ev.rsvp ? 'rgba(76,201,160,0.12)' : GRAD,
                  color: ev.rsvp ? '#4cc9a0' : 'white',
                }}>
                  {ev.rsvp ? '✓ Going' : 'RSVP'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}