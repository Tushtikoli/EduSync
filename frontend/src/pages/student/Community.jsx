import { useState, useRef } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import { EVENTS, getRsvps, saveRsvps } from '../../data/events'

const GRAD = 'linear-gradient(135deg, #ff8c69, #ffb347)'
const CARD = { background: 'rgba(255,255,255,0.88)', borderRadius: '20px', padding: '1.25rem', boxShadow: '0 4px 14px rgba(176,196,222,0.25)' }
const ME = localStorage.getItem('full_name') || 'You'
const HOUR = 3600 * 1000
const now = () => Date.now()

const timeAgo = (t) => {
  const m = Math.floor((now() - t) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m / 60)
  return h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago'
}

const START_STORIES = [
  { id: 's1', author: 'Prof. Sharma', type: 'text', text: 'DS test on Monday. Revise graphs!', bg: 'linear-gradient(135deg,#9b8ec4,#ff8c69)', createdAt: now() - 2 * HOUR },
  { id: 's2', author: 'Coding Club', type: 'text', text: 'Hackathon team sign-up open', bg: 'linear-gradient(135deg,#4cc9a0,#ffb347)', createdAt: now() - 5 * HOUR },
  { id: 's3', author: 'Diya Mehta', type: 'text', text: 'Library is quiet today', bg: 'linear-gradient(135deg,#ff6b6b,#ffb347)', createdAt: now() - 9 * HOUR },
]

const START_POSTS = [
  { id: 1, author: 'Prof. Sharma', role: 'Teacher', createdAt: now() - 2 * HOUR, text: 'Mid-sem notes for Data Structures are in Study Material.', media: null, expiresAt: null, vote: 0, likes: 12, dislikes: 0, comments: [{ id: 1, author: 'Aarohi', text: 'Thank you sir!' }] },
  { id: 2, author: 'Aarohi Patil', role: 'Student', createdAt: now() - 5 * HOUR, text: 'Anyone want a DBMS study group this weekend?', media: null, expiresAt: now() + 19 * HOUR, vote: 0, likes: 7, dislikes: 0, comments: [] },
]

export default function Community() {
  const [tab, setTab] = useState('feed')
  const [stories, setStories] = useState(START_STORIES)
  const [posts, setPosts] = useState(START_POSTS)
  const [rsvps, setRsvps] = useState(getRsvps)
  const [draft, setDraft] = useState('')
  const [media, setMedia] = useState(null)
  const [temp, setTemp] = useState(false)
  const [open, setOpen] = useState(null)
  const [viewer, setViewer] = useState(null)
  const [toast, setToast] = useState('')
  const [cText, setCText] = useState({})
  const postFile = useRef(null)
  const storyFile = useRef(null)

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 1800) }

  const pick = (file) => {
    if (!file) return null
    const type = file.type.startsWith('video') ? 'video' : 'image'
    return { type, url: URL.createObjectURL(file) }
  }

  const addStory = (e) => {
    const m = pick(e.target.files[0])
    if (!m) return
    setStories(s => [{ id: 's' + now(), author: ME, type: m.type, url: m.url, createdAt: now() }, ...s])
    e.target.value = ''
    flash('Snap added for 24 hours')
  }

  const addPost = () => {
    const t = draft.trim()
    if (!t && !media) return
    setPosts(p => [{
      id: now(), author: ME, role: 'Student', createdAt: now(), text: t, media,
      expiresAt: temp ? now() + 24 * HOUR : null, vote: 0, likes: 0, dislikes: 0, comments: [],
    }, ...p])
    setDraft(''); setMedia(null); setTemp(false)
  }

  const vote = (id, v) => setPosts(p => p.map(x => {
    if (x.id !== id) return x
    const nv = x.vote === v ? 0 : v
    return {
      ...x, vote: nv,
      likes: x.likes - (x.vote === 1 ? 1 : 0) + (nv === 1 ? 1 : 0),
      dislikes: x.dislikes - (x.vote === -1 ? 1 : 0) + (nv === -1 ? 1 : 0),
    }
  }))

  const share = async (id) => {
    const link = window.location.origin + '/student/community#post-' + id
    try { await navigator.clipboard.writeText(link); flash('Link copied') } catch { flash('Could not copy') }
  }

  const addComment = (id) => {
    const t = (cText[id] || '').trim()
    if (!t) return
    setPosts(p => p.map(x => x.id === id ? { ...x, comments: [...x.comments, { id: now(), author: ME, text: t }] } : x))
    setCText(c => ({ ...c, [id]: '' }))
  }

  const toggleRsvp = (id) => {
    const next = rsvps.includes(id) ? rsvps.filter(x => x !== id) : [...rsvps, id]
    setRsvps(next); saveRsvps(next)
  }

  const liveStories = stories.filter(s => now() - s.createdAt < 24 * HOUR)
  const livePosts = posts.filter(p => !p.expiresAt || p.expiresAt > now())

  const tabBtn = (key, label) => (
    <button onClick={() => setTab(key)} style={{
      padding: '0.6rem 1.4rem', borderRadius: '999px', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem',
      background: tab === key ? GRAD : 'rgba(255,255,255,0.8)', color: tab === key ? 'white' : '#8898aa',
    }}>{label}</button>
  )

  const renderMedia = (m) => m.type === 'video'
    ? <video src={m.url} controls style={{ width: '100%', borderRadius: '14px', maxHeight: '420px', background: '#000' }} />
    : <img src={m.url} alt="" style={{ width: '100%', borderRadius: '14px', maxHeight: '420px', objectFit: 'cover' }} />

  const react = (active, color) => ({ cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem', color: active ? color : '#8898aa', userSelect: 'none' })

  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e', margin: 0 }}>Community</h1>
        <p style={{ color: '#8898aa', margin: '0.25rem 0 1rem' }}>Snaps, posts and events from your campus.</p>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          {tabBtn('feed', 'Feed')}
          {tabBtn('events', 'Events')}
        </div>

        {tab === 'feed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ ...CARD, display: 'flex', gap: '1rem', overflowX: 'auto' }}>
              <div onClick={() => storyFile.current.click()} style={{ textAlign: 'center', cursor: 'pointer', flexShrink: 0 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px dashed #ff8c69', color: '#ff8c69', fontSize: '1.8rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</div>
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.72rem', color: '#8898aa', fontWeight: 700 }}>Your snap</p>
              </div>
              <input ref={storyFile} type="file" accept="image/*,video/*" onChange={addStory} style={{ display: 'none' }} />
              {liveStories.map(s => (
                <div key={s.id} onClick={() => setViewer(s)} style={{ textAlign: 'center', cursor: 'pointer', flexShrink: 0 }}>
                  <div style={{ padding: 3, borderRadius: '50%', background: GRAD }}>
                    <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#fff', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#ff8c69', fontSize: '1.2rem' }}>
                      {s.author[0]}
                    </div>
                  </div>
                  <p style={{ margin: '0.3rem 0 0', fontSize: '0.72rem', color: '#1a1a2e', fontWeight: 700, maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.author}</p>
                </div>
              ))}
            </div>

            <div style={CARD}>
              <textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Share something with campus..." rows={3}
                style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem', borderRadius: '14px', border: '1px solid rgba(176,196,222,0.7)', outline: 'none', fontSize: '0.9rem', color: '#1a1a2e', resize: 'none', fontFamily: 'inherit' }} />
              {media && <div style={{ marginTop: '0.6rem' }}>{renderMedia(media)}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.7rem', flexWrap: 'wrap' }}>
                <button onClick={() => postFile.current.click()} style={{ padding: '0.5rem 1rem', borderRadius: '12px', border: '1px solid rgba(176,196,222,0.7)', background: 'white', cursor: 'pointer', fontWeight: 700, color: '#8898aa' }}>{'\u{1F4F7}'} Photo / Video</button>
                <input ref={postFile} type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={e => { setMedia(pick(e.target.files[0])); e.target.value = '' }} />
                <button onClick={() => setTemp(t => !t)} style={{ padding: '0.5rem 1rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 700, border: '1px solid ' + (temp ? '#9b8ec4' : 'rgba(176,196,222,0.7)'), background: temp ? 'rgba(155,142,196,0.15)' : 'white', color: temp ? '#9b8ec4' : '#8898aa' }}>
                  {temp ? '\u23F3 Disappears in 24h' : '\u{1F4CC} Permanent'}
                </button>
                <div style={{ flex: 1 }} />
                <button onClick={addPost} style={{ padding: '0.55rem 1.5rem', borderRadius: '12px', border: 'none', cursor: 'pointer', color: 'white', fontWeight: 800, background: GRAD }}>Post</button>
              </div>
            </div>

            {livePosts.map(p => (
              <div key={p.id} style={CARD}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: GRAD, color: 'white', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{p.author[0]}</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e', fontSize: '0.9rem' }}>{p.author}</p>
                    <p style={{ margin: 0, color: '#8898aa', fontSize: '0.75rem' }}>{p.role} {'\u00B7'} {timeAgo(p.createdAt)}</p>
                  </div>
                  {p.expiresAt && <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#9b8ec4', background: 'rgba(155,142,196,0.15)', padding: '0.25rem 0.7rem', borderRadius: '999px' }}>{'\u23F3'} 24h</span>}
                </div>
                {p.text && <p style={{ margin: '0 0 0.8rem', color: '#1a1a2e', fontSize: '0.95rem', lineHeight: 1.5 }}>{p.text}</p>}
                {p.media && <div style={{ marginBottom: '0.8rem' }}>{renderMedia(p.media)}</div>}
                <div style={{ display: 'flex', gap: '1.3rem' }}>
                  <span onClick={() => vote(p.id, 1)} style={react(p.vote === 1, '#ff6b6b')}>{p.vote === 1 ? '\u2665' : '\u2661'} {p.likes}</span>
                  <span onClick={() => vote(p.id, -1)} style={react(p.vote === -1, '#9b8ec4')}>{'\u{1F44E}'} {p.dislikes}</span>
                  <span onClick={() => setOpen(open === p.id ? null : p.id)} style={react(open === p.id, '#ff8c69')}>{'\u{1F4AC}'} {p.comments.length}</span>
                  <span onClick={() => share(p.id)} style={react(false, '')}>{'\u2197'} Share</span>
                </div>
                {open === p.id && (
                  <div style={{ marginTop: '0.9rem', borderTop: '1px solid rgba(176,196,222,0.4)', paddingTop: '0.8rem' }}>
                    {p.comments.map(c => (
                      <p key={c.id} style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#1a1a2e' }}><b>{c.author}</b> {c.text}</p>
                    ))}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input value={cText[p.id] || ''} onChange={e => setCText(c => ({ ...c, [p.id]: e.target.value }))} onKeyDown={e => e.key === 'Enter' && addComment(p.id)} placeholder="Add a comment..."
                        style={{ flex: 1, padding: '0.55rem 0.9rem', borderRadius: '12px', border: '1px solid rgba(176,196,222,0.7)', outline: 'none', fontSize: '0.85rem' }} />
                      <button onClick={() => addComment(p.id)} style={{ padding: '0 1.1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', color: 'white', fontWeight: 800, background: GRAD }}>Send</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'events' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {EVENTS.map(ev => {
              const going = rsvps.includes(ev.id)
              const count = ev.going + (going ? 1 : 0)
              return (
                <div key={ev.id} style={{ ...CARD, display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', borderLeft: '6px solid ' + ev.color }}>
                  <div style={{ width: 64, height: 64, borderRadius: '18px', background: ev.color + '20', fontSize: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ev.icon}</div>
                  <div style={{ flex: 1, minWidth: '190px' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e' }}>{ev.title}</p>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, color: ev.color, background: ev.color + '18', padding: '0.15rem 0.6rem', borderRadius: '999px' }}>{ev.cat}</span>
                      {count > 40 && <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#ff6b6b' }}>{'\u{1F525}'} Trending</span>}
                    </div>
                    <p style={{ margin: '0.25rem 0 0', color: '#8898aa', fontSize: '0.8rem' }}>{'\u{1F4C5}'} {ev.date} {'\u00B7'} {'\u23F0'} {ev.time}</p>
                    <p style={{ margin: '0.15rem 0 0', color: '#8898aa', fontSize: '0.8rem' }}>{'\u{1F4CD}'} {ev.place} {'\u00B7'} {'\u{1F465}'} {count} going</p>
                  </div>
                  <button onClick={() => toggleRsvp(ev.id)} style={{
                    padding: '0.65rem 1.4rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 800,
                    border: going ? '1px solid #4cc9a0' : 'none',
                    background: going ? 'rgba(76,201,160,0.12)' : GRAD,
                    color: going ? '#4cc9a0' : 'white',
                  }}>{going ? '\u2713 Going' : 'RSVP'}</button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {viewer && (
        <div onClick={() => setViewer(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(10,10,25,0.92)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ color: 'white', fontWeight: 800, margin: 0 }}>{viewer.author} {'\u00B7'} {timeAgo(viewer.createdAt)}</p>
          {viewer.type === 'text' && (
            <div style={{ width: 'min(360px, 90vw)', height: 'min(560px, 70vh)', borderRadius: '24px', background: viewer.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', color: 'white', fontWeight: 800, fontSize: '1.5rem' }}>{viewer.text}</div>
          )}
          {viewer.type === 'image' && <img src={viewer.url} alt="" style={{ maxWidth: '90vw', maxHeight: '75vh', borderRadius: '20px' }} />}
          {viewer.type === 'video' && <video src={viewer.url} autoPlay controls onClick={e => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '75vh', borderRadius: '20px' }} />}
          <p style={{ color: '#aab', fontSize: '0.8rem', margin: 0 }}>Tap anywhere to close</p>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '0.7rem 1.4rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.85rem', zIndex: 60 }}>{toast}</div>
      )}
    </DashboardLayout>
  )
}
