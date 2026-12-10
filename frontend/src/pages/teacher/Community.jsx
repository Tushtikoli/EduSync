import { useState, useEffect } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'
import { errText } from '../../utils/dates'

const C = { ink: '#1a1a2e', white: '#ffffff', cream: '#fff8ea', violet: '#6c4dff', lime: '#c6f432', sun: '#ffc93c', coral: '#ff8a7a', aqua: '#3fd9c6' }
const FONT = "'Fredoka', 'Poppins', sans-serif"
const card = (bg) => ({ background: bg, border: `2.5px solid ${C.ink}`, borderRadius: '18px', boxShadow: `4px 4px 0 ${C.ink}` })
const btn = (bg, small) => ({ padding: small ? '0.3rem 0.8rem' : '0.5rem 1.1rem', borderRadius: 999, border: `2.5px solid ${C.ink}`, background: bg, color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: small ? '0.8rem' : '0.95rem', cursor: 'pointer' })

const timeAgo = (iso) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m / 60)
  return h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago'
}

export default function TeacherCommunity() {
  const [posts, setPosts] = useState([])
  const [filter, setFilter] = useState('all')   // all | Student | Teacher
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(null)

  const load = async () => {
    try {
      const res = await api.get('/community/posts')
      setPosts(Array.isArray(res.data) ? res.data : [])
      setError('')
    } catch (e) {
      setError('Cannot load posts. ' + errText(e))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2500) }
  const swap = (updated) => setPosts((list) => list.map((p) => (p.id === updated.id ? updated : p)))

  const post = async () => {
    const t = draft.trim()
    if (!t) return
    try {
      const res = await api.post('/community/posts', { text: t, temp: false })
      setPosts((list) => [res.data, ...list])
      setDraft('')
    } catch (e) { flash('Post failed. ' + errText(e)) }
  }

  const removePost = async (p) => {
    if (!window.confirm(`Delete this post by ${p.author}? Comments go away too.`)) return
    try {
      await api.delete('/community/posts/' + p.id)
      setPosts((list) => list.filter((x) => x.id !== p.id))
      flash('Post deleted.')
    } catch (e) { flash('Delete failed. ' + errText(e)) }
  }

  const removeComment = async (p, c) => {
    if (!window.confirm(`Delete comment by ${c.author}?`)) return
    try {
      await api.delete('/community/comments/' + c.id)
      swap({ ...p, comments: p.comments.filter((x) => x.id !== c.id) })
    } catch (e) { flash('Delete failed. ' + errText(e)) }
  }

  const shown = filter === 'all' ? posts : posts.filter((p) => p.role === filter)

  return (
    <DashboardLayout role="teacher">
      <div style={{ maxWidth: 760, margin: '0 auto', fontFamily: FONT, color: C.ink }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.1 }}>Community</h1>
        <p style={{ margin: '0.4rem 0 1.25rem', opacity: 0.7 }}>See every student post. Delete posts or comments that break the rules.</p>

        <div style={{ ...card(C.sun), padding: '1rem', marginBottom: '1.25rem' }}>
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder="Post a notice for students..."
            style={{ width: '100%', boxSizing: 'border-box', padding: '0.7rem 1rem', borderRadius: 14, border: `2.5px solid ${C.ink}`, fontFamily: 'inherit', fontSize: '0.95rem', resize: 'none' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.6rem' }}>
            <button style={btn(C.lime)} onClick={post}>Post</button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <button style={btn(filter === 'all' ? C.lime : C.white)} onClick={() => setFilter('all')}>All ({posts.length})</button>
          <button style={btn(filter === 'Student' ? C.lime : C.white)} onClick={() => setFilter('Student')}>Students</button>
          <button style={btn(filter === 'Teacher' ? C.lime : C.white)} onClick={() => setFilter('Teacher')}>Teachers</button>
          <button style={btn(C.aqua)} onClick={load}>Refresh</button>
        </div>

        {msg && <p style={{ ...card(C.aqua), padding: '0.6rem 1rem', fontWeight: 700 }}>{msg}</p>}
        {loading && <p>Loading...</p>}
        {error && <p style={{ ...card(C.coral), padding: '0.8rem 1rem' }}>{error}</p>}
        {!loading && !error && shown.length === 0 && <p>No posts yet.</p>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {shown.map((p) => (
            <div key={p.id} style={{ ...card(C.white), padding: '1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.7rem' }}>
                <div style={{ width: 42, height: 42, borderRadius: '50%', border: `2.5px solid ${C.ink}`, background: p.role === 'Teacher' ? C.violet : C.lime, color: p.role === 'Teacher' ? C.white : C.ink, fontWeight: 700, display: 'grid', placeItems: 'center' }}>
                  {(p.author || '?')[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 700 }}>{p.author}</p>
                  <p style={{ margin: 0, fontSize: '0.78rem', opacity: 0.65 }}>{p.role} {'\u00B7'} {timeAgo(p.created_at)}{p.expires_at ? ' \u00B7 disappears in 24h' : ''}</p>
                </div>
                {p.can_delete && <button style={btn(C.coral, true)} onClick={() => removePost(p)}>Delete</button>}
              </div>
              <p style={{ margin: '0 0 0.8rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{p.text}</p>
              <div style={{ display: 'flex', gap: '1.1rem', fontWeight: 700, fontSize: '0.85rem' }}>
                <span>Likes {p.likes}</span>
                <span>Dislikes {p.dislikes}</span>
                <span onClick={() => setOpen(open === p.id ? null : p.id)} style={{ cursor: 'pointer', textDecoration: 'underline' }}>
                  Comments {p.comments.length}
                </span>
              </div>
              {open === p.id && (
                <div style={{ marginTop: '0.8rem', borderTop: `2px dashed ${C.ink}`, paddingTop: '0.7rem' }}>
                  {p.comments.length === 0 && <p style={{ margin: 0, opacity: 0.6, fontSize: '0.85rem' }}>No comments.</p>}
                  {p.comments.map((c) => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', fontSize: '0.88rem' }}>
                      <span style={{ flex: 1 }}><b>{c.author}</b> {c.text}</span>
                      {c.can_delete && <button style={btn(C.coral, true)} onClick={() => removeComment(p, c)}>Delete</button>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
