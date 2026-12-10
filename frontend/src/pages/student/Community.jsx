import { useState, useEffect, useRef } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { fmtDay, errText } from '../../utils/dates'
import EventCover from '../../components/EventCover'

const GRAD = 'linear-gradient(135deg, #ff8c69, #ffb347)'
const CARD = { background: 'rgba(255,255,255,0.88)', borderRadius: '20px', padding: '1.25rem', boxShadow: '0 4px 14px rgba(176,196,222,0.25)' }
const ME = localStorage.getItem('full_name') || 'You'
const HOUR = 3600 * 1000
const now = () => Date.now()

const timeAgo = (iso) => {
  const m = Math.floor((now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m / 60)
  return h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago'
}

export default function Community() {
  const [tab, setTab] = useState('feed')
  const [stories, setStories] = useState([])          // snaps live in this browser only
  const [posts, setPosts] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState('')
  const [temp, setTemp] = useState(false)
  const [open, setOpen] = useState(null)
  const [viewer, setViewer] = useState(null)
  const [toast, setToast] = useState('')
  const [cText, setCText] = useState({})
  const storyFile = useRef(null)

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2200) }
  const swap = (u) => setPosts((list) => list.map((p) => (p.id === u.id ? u : p)))

  const loadPosts = async () => {
    try {
      const r = await api.get('/community/posts')
      setPosts(Array.isArray(r.data) ? r.data : [])
    } catch (e) { flash('Cannot load posts. ' + errText(e)) }
    finally { setLoading(false) }
  }
  const loadEvents = async () => {
    try {
      const r = await api.get('/events')
      setEvents(Array.isArray(r.data) ? r.data : [])
    } catch (e) { flash('Cannot load events. ' + errText(e)) }
  }
  useEffect(() => { loadPosts(); loadEvents() }, [])

  const addStory = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const type = file.type.startsWith('video') ? 'video' : 'image'
    setStories((s) => [{ id: 's' + now(), author: ME, type, url: URL.createObjectURL(file), createdAt: new Date().toISOString() }, ...s])
    e.target.value = ''
    flash('Snap added (only on this device)')
  }

  const addPost = async () => {
    const t = draft.trim()
    if (!t) return
    try {
      const r = await api.post('/community/posts', { text: t, temp })
      setPosts((list) => [r.data, ...list])
      setDraft(''); setTemp(false)
    } catch (e) { flash('Post failed. ' + errText(e)) }
  }

  const removePost = async (p) => {
    if (!window.confirm('Delete your post?')) return
    try {
      await api.delete('/community/posts/' + p.id)
      setPosts((list) => list.filter((x) => x.id !== p.id))
    } catch (e) { flash('Delete failed. ' + errText(e)) }
  }

  const vote = async (p, v) => {
    try {
      const r = await api.post(`/community/posts/${p.id}/vote`, { value: p.my_vote === v ? 0 : v })
      swap(r.data)
    } catch (e) { flash('Vote failed. ' + errText(e)) }
  }

  const addComment = async (p) => {
    const t = (cText[p.id] || '').trim()
    if (!t) return
    try {
      const r = await api.post(`/community/posts/${p.id}/comments`, { text: t })
      swap(r.data)
      setCText((c) => ({ ...c, [p.id]: '' }))
    } catch (e) { flash('Comment failed. ' + errText(e)) }
  }

  const removeComment = async (p, c) => {
    try {
      await api.delete('/community/comments/' + c.id)
      swap({ ...p, comments: p.comments.filter((x) => x.id !== c.id) })
    } catch (e) { flash('Delete failed. ' + errText(e)) }
  }

  const share = async (id) => {
    const link = window.location.origin + '/student/community#post-' + id
    try { await navigator.clipboard.writeText(link); flash('Link copied') } catch { flash('Could not copy') }
  }

  const toggleRsvp = async (ev) => {
    try {
      const r = ev.i_reserved ? await api.delete(`/events/${ev.id}/rsvp`) : await api.post(`/events/${ev.id}/rsvp`)
      setEvents((list) => list.map((x) => (x.id === ev.id ? r.data : x)))
    } catch (e) { flash(e.response?.data?.detail || 'Could not update seat.') }
  }

  const liveStories = stories.filter((s) => now() - new Date(s.createdAt).getTime() < 24 * HOUR)

  const tabBtn = (key, label) => (
    <button onClick={() => setTab(key)} style={{
      padding: '0.6rem 1.4rem', borderRadius: '999px', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem',
      background: tab === key ? GRAD : 'rgba(255,255,255,0.8)', color: tab === key ? 'white' : '#8898aa',
    }}>{label}</button>
  )

  const react = (active, color) => ({ cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem', color: active ? color : '#8898aa', userSelect: 'none' })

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
            <div style={{ ...CARD, display: 'flex', gap: '1rem', overflowX: 'auto' }}>
              <div onClick={() => storyFile.current.click()} style={{ textAlign: 'center', cursor: 'pointer', flexShrink: 0 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px dashed #ff8c69', color: '#ff8c69', fontSize: '1.8rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</div>
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.72rem', color: '#8898aa', fontWeight: 700 }}>Your snap</p>
              </div>
              <input ref={storyFile} type="file" accept="image/*,video/*" onChange={addStory} style={{ display: 'none' }} />
              {liveStories.map((s) => (
                <div key={s.id} onClick={() => setViewer(s)} style={{ textAlign: 'center', cursor: 'pointer', flexShrink: 0 }}>
                  <div style={{ padding: 3, borderRadius: '50%', background: GRAD }}>
                    <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#fff', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#ff8c69', fontSize: '1.2rem' }}>{s.author[0]}</div>
                  </div>
                  <p style={{ margin: '0.3rem 0 0', fontSize: '0.72rem', color: '#1a1a2e', fontWeight: 700, maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.author}</p>
                </div>
              ))}
            </div>

            <div style={CARD}>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Share something with campus..." rows={3}
                style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem', borderRadius: '14px', border: '1px solid rgba(176,196,222,0.7)', outline: 'none', fontSize: '0.9rem', color: '#1a1a2e', resize: 'none', fontFamily: 'inherit' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.7rem', flexWrap: 'wrap' }}>
                <button onClick={() => setTemp((t) => !t)} style={{ padding: '0.5rem 1rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 700, border: '1px solid ' + (temp ? '#9b8ec4' : 'rgba(176,196,222,0.7)'), background: temp ? 'rgba(155,142,196,0.15)' : 'white', color: temp ? '#9b8ec4' : '#8898aa' }}>
                  {temp ? 'Disappears in 24h' : 'Permanent'}
                </button>
                <div style={{ flex: 1 }} />
                <button onClick={addPost} style={{ padding: '0.55rem 1.5rem', borderRadius: '12px', border: 'none', cursor: 'pointer', color: 'white', fontWeight: 800, background: GRAD }}>Post</button>
              </div>
            </div>

            {loading && <p style={{ color: '#8898aa' }}>Loading...</p>}
            {!loading && posts.length === 0 && <div style={{ ...CARD, color: '#8898aa', textAlign: 'center' }}>No posts yet. Be the first!</div>}

            {posts.map((p) => (
              <div key={p.id} style={CARD}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: GRAD, color: 'white', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{(p.author || '?')[0]}</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e', fontSize: '0.9rem' }}>{p.author}</p>
                    <p style={{ margin: 0, color: '#8898aa', fontSize: '0.75rem' }}>{p.role} {'\u00B7'} {timeAgo(p.created_at)}</p>
                  </div>
                  {p.expires_at && <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#9b8ec4', background: 'rgba(155,142,196,0.15)', padding: '0.25rem 0.7rem', borderRadius: '999px' }}>24h</span>}
                  {p.can_delete && <span onClick={() => removePost(p)} style={{ cursor: 'pointer', fontSize: '0.78rem', fontWeight: 800, color: '#ff6b6b' }}>Delete</span>}
                </div>
                <p style={{ margin: '0 0 0.8rem', color: '#1a1a2e', fontSize: '0.95rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{p.text}</p>
                <div style={{ display: 'flex', gap: '1.3rem' }}>
                  <span onClick={() => vote(p, 1)} style={react(p.my_vote === 1, '#ff6b6b')}>{p.my_vote === 1 ? '\u2665' : '\u2661'} {p.likes}</span>
                  <span onClick={() => vote(p, -1)} style={react(p.my_vote === -1, '#9b8ec4')}>{'\u{1F44E}'} {p.dislikes}</span>
                  <span onClick={() => setOpen(open === p.id ? null : p.id)} style={react(open === p.id, '#ff8c69')}>{'\u{1F4AC}'} {p.comments.length}</span>
                  <span onClick={() => share(p.id)} style={react(false, '')}>{'\u2197'} Share</span>
                </div>
                {open === p.id && (
                  <div style={{ marginTop: '0.9rem', borderTop: '1px solid rgba(176,196,222,0.4)', paddingTop: '0.8rem' }}>
                    {p.comments.map((c) => (
                      <p key={c.id} style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#1a1a2e' }}>
                        <b>{c.author}</b> {c.text}
                        {c.can_delete && <span onClick={() => removeComment(p, c)} style={{ marginLeft: 8, cursor: 'pointer', color: '#ff6b6b', fontWeight: 800, fontSize: '0.75rem' }}>Delete</span>}
                      </p>
                    ))}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input value={cText[p.id] || ''} onChange={(e) => setCText((c) => ({ ...c, [p.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && addComment(p)} placeholder="Add a comment..."
                        style={{ flex: 1, padding: '0.55rem 0.9rem', borderRadius: '12px', border: '1px solid rgba(176,196,222,0.7)', outline: 'none', fontSize: '0.85rem' }} />
                      <button onClick={() => addComment(p)} style={{ padding: '0 1.1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', color: 'white', fontWeight: 800, background: GRAD }}>Send</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'events' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {events.length === 0 && <div style={{ ...CARD, color: '#8898aa', textAlign: 'center' }}>No events yet.</div>}
            {events.map((ev) => {
              const going = ev.i_reserved
              const full = ev.seats_left <= 0 && !going
              return (
                <div key={ev.id} style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
                  <EventCover title={ev.title} height={120} />
                  <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '190px' }}>
                      <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e' }}>{ev.title}</p>
                      <p style={{ margin: '0.25rem 0 0', color: '#8898aa', fontSize: '0.8rem' }}>{fmtDay(ev.event_date)} {'\u00B7'} {ev.location}</p>
                      <p style={{ margin: '0.15rem 0 0', color: '#8898aa', fontSize: '0.8rem' }}>{ev.seats_taken} going {'\u00B7'} {ev.seats_left} seats left</p>
                    </div>
                    <button disabled={full} onClick={() => toggleRsvp(ev)} style={{
                      padding: '0.65rem 1.4rem', borderRadius: '12px', cursor: full ? 'default' : 'pointer', fontWeight: 800,
                      border: going ? '1px solid #4cc9a0' : 'none',
                      background: going ? 'rgba(76,201,160,0.12)' : GRAD,
                      color: going ? '#4cc9a0' : 'white', opacity: full ? 0.5 : 1,
                    }}>{full ? 'Full' : going ? 'Going' : 'RSVP'}</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {viewer && (
        <div onClick={() => setViewer(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(10,10,25,0.92)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ color: 'white', fontWeight: 800, margin: 0 }}>{viewer.author} {'\u00B7'} {timeAgo(viewer.createdAt)}</p>
          {viewer.type === 'image' && <img src={viewer.url} alt="" style={{ maxWidth: '90vw', maxHeight: '75vh', borderRadius: '20px' }} />}
          {viewer.type === 'video' && <video src={viewer.url} autoPlay controls onClick={(e) => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '75vh', borderRadius: '20px' }} />}
          <p style={{ color: '#aab', fontSize: '0.8rem', margin: 0 }}>Tap anywhere to close</p>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '0.7rem 1.4rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.85rem', zIndex: 60 }}>{toast}</div>
      )}
    </DashboardLayout>
  )
}
