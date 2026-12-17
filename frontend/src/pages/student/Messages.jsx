import { useState, useRef, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardLayout from '../../layouts/DashboardLayout'
import api from '../../services/api'

const why = (e) => {
  const d = e?.response?.data?.detail
  return typeof d === 'string' ? d : 'Could not reach the server. Is the backend running?'
}

const EMOJIS = ['😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎', '🤩', '🥳', '😇', '🙂', '😉', '😋', '🤔',
  '😅', '😭', '😢', '😡', '😴', '🤗', '🙄', '😬', '👍', '👎', '👏', '🙌', '🙏', '💪', '👋', '🤝',
  '✌️', '🔥', '⭐', '✨', '🎉', '💯', '❤️', '💙', '💜', '💚', '💛', '📚', '✏️', '📝', '🎓', '⏰', '✅', '❌']

const clock = (iso) => {
  try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) } catch { return '' }
}

export default function Messages({ embedded, role = 'student' }) {
  const [people, setPeople] = useState([])
  const [active, setActive] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)   // message being edited
  const [menuId, setMenuId] = useState(null)     // message whose Edit / Unsend row is open
  const [showEmoji, setShowEmoji] = useState(false)
  const [target, setTarget] = useState(() => new URLSearchParams(window.location.search).get('with') || sessionStorage.getItem('es-chat-with'))
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const [params] = useSearchParams()
  const wanted = params.get('with')

  // people list + unread numbers + last message, refreshed every 4 seconds
  useEffect(() => {
    let live = true
    const load = () => api.get('/chat/users').then(r => live && setPeople(r.data)).catch(e => live && setError(why(e)))
    load()
    const timer = setInterval(load, 4000)
    return () => { live = false; clearInterval(timer) }
  }, [])

  // the bell tells us which chat to open (by link, by event, or by saved note)
  useEffect(() => { if (wanted) setTarget(wanted) }, [wanted])
  useEffect(() => {
    const onOpen = (e) => setTarget(e.detail)
    window.addEventListener('es-open-chat', onOpen)
    return () => window.removeEventListener('es-open-chat', onOpen)
  }, [])
  useEffect(() => {
    if (!target) return
    const p = people.find(x => x.id === target)
    if (p) { setActive(p); setTarget(null); sessionStorage.removeItem('es-chat-with') }
  }, [target, people])

  // new messages in the open chat, every 4 seconds
  useEffect(() => {
    setMsgs([]); setEditing(null); setMenuId(null); setShowEmoji(false)
    if (!active) return
    let live = true
    const load = () => api.get(`/chat/${active.id}`).then(r => live && setMsgs(r.data)).catch(e => live && setError(why(e)))
    load()
    const timer = setInterval(load, 4000)
    return () => { live = false; clearInterval(timer) }
  }, [active])

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }) }, [msgs.length])

  const reload = async () => {
    const r = await api.get(`/chat/${active.id}`)
    setMsgs(r.data)
  }

  const send = async () => {
    const t = text.trim()
    if (!t || !active) return
    try {
      if (editing) await api.patch(`/chat/message/${editing.id}`, { text: t })
      else await api.post(`/chat/${active.id}`, { text: t })
      setText(''); setError(''); setEditing(null); setShowEmoji(false)
      await reload()
    } catch (e) { setError(why(e)) }
  }

  const startEdit = (m) => {
    setEditing(m); setText(m.text); setMenuId(null); setShowEmoji(false); setError('')
    setTimeout(() => inputRef.current?.focus(), 0)
  }
  const cancelEdit = () => { setEditing(null); setText('') }

  const unsend = async (m) => {
    if (!window.confirm('Unsend this message for everyone?')) return
    try {
      await api.delete(`/chat/message/${m.id}`)
      setMenuId(null); setError('')
      if (editing?.id === m.id) cancelEdit()
      await reload()
    } catch (e) { setError(why(e)) }
  }

  const addEmoji = (em) => {
    const el = inputRef.current
    const s = el?.selectionStart ?? text.length
    const e = el?.selectionEnd ?? s
    setText(text.slice(0, s) + em + text.slice(e))
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + em.length, s + em.length) })
  }

  // unread first, then newest chat, then A to Z
  const sorted = [...people].sort((a, b) =>
    (b.unread > 0) - (a.unread > 0) || (b.last_at || '').localeCompare(a.last_at || '') || a.name.localeCompare(b.name))

  const box = { borderRadius: 26, padding: '0.9rem', background: 'white' }
  const tiny = { border: '2px solid #1B1340', background: 'white', borderRadius: 999, padding: '2px 12px', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', color: '#1B1340' }

  const page = (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      {!embedded && <h1>Messages</h1>}
      <div style={{ display: 'flex', gap: 20, height: '66vh', minHeight: 420, flexWrap: 'wrap' }}>
        <div className="es-box" style={{ ...box, width: 260, height: '100%', overflowY: 'auto' }}>
          {sorted.map(p => (
            <div className="es-tile" data-on={active?.id === p.id} key={p.id}
              onClick={() => { setActive(p); setError('') }}
              style={{ padding: '0.7rem 1rem', marginBottom: 14, cursor: 'pointer', position: 'relative' }}>
              {p.unread > 0 && active?.id !== p.id && (
                <span style={{ position: 'absolute', top: -8, right: -6, minWidth: 24, height: 24, padding: '0 6px', boxSizing: 'border-box', borderRadius: 999, background: '#FF4D6D', color: 'white', border: '2.5px solid #1B1340', fontSize: '0.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{p.unread}</span>
              )}
              <p style={{ margin: 0, fontWeight: 700 }}>{p.name}</p>
              <p style={{ margin: 0, fontSize: '0.72rem', textTransform: 'capitalize' }}>{p.role}</p>
              {p.email && <p style={{ margin: 0, fontSize: '0.7rem', wordBreak: 'break-all' }}>{p.email}</p>}
              {p.last_text && (
                <p style={{ margin: '2px 0 0', fontSize: '0.72rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: p.unread > 0 ? 800 : 500 }}>{p.last_text}</p>
              )}
            </div>
          ))}
        </div>

        <div className="es-box" style={{ ...box, flex: 1, minWidth: 260, height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <b>{active ? active.name : 'Pick a person to chat'}</b>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, padding: '0.8rem 0' }}>
            {msgs.map(m => (
              <div key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '70%', display: 'flex', flexDirection: 'column', alignItems: m.mine ? 'flex-end' : 'flex-start' }}>
                {m.deleted ? (
                  <div style={{ padding: '0.5rem 1rem', borderRadius: 18, border: '2px dashed #9A93C0', color: '#7A74A0', fontStyle: 'italic' }}>🚫 Message unsent</div>
                ) : (
                  <div
                    onClick={() => m.mine && setMenuId(menuId === m.id ? null : m.id)}
                    style={{ padding: '0.6rem 1rem', borderRadius: 18, border: '2.5px solid #1B1340', background: m.mine ? '#C6F432' : '#D4CCFF', color: '#1B1340', cursor: m.mine ? 'pointer' : 'default', wordBreak: 'break-word' }}>
                    {m.text}
                  </div>
                )}
                <span style={{ fontSize: '0.65rem', color: '#7A74A0', marginTop: 2 }}>
                  {clock(m.at)}{m.edited && !m.deleted ? ' · edited' : ''}
                </span>
                {m.mine && !m.deleted && menuId === m.id && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button style={tiny} onClick={() => startEdit(m)}>✏️ Edit</button>
                    <button style={{ ...tiny, background: '#FFE0E6' }} onClick={() => unsend(m)}>🗑 Unsend</button>
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {error && <p style={{ color: '#d6336c', fontWeight: 700, margin: '0 0 6px' }}>{error}</p>}
          {editing && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, fontWeight: 700, fontSize: '0.85rem' }}>
              ✏️ Editing message
              <button style={tiny} onClick={cancelEdit}>Cancel</button>
            </div>
          )}

          {showEmoji && (
            <div style={{ position: 'absolute', left: 16, bottom: 78, zIndex: 5, width: 'min(330px, 90%)', background: 'white', border: '2.5px solid #1B1340', borderRadius: 20, boxShadow: '4px 4px 0 #1B1340', padding: 10, display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 4 }}>
              {EMOJIS.map(em => (
                <button key={em} onClick={() => addEmoji(em)} style={{ fontSize: '1.3rem', background: 'none', border: 'none', cursor: 'pointer', padding: 2, borderRadius: 8 }}>{em}</button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="es-btn" onClick={() => setShowEmoji(v => !v)} disabled={!active} aria-label="Emoji" style={{ fontSize: '1.2rem', padding: '0 14px' }}>😊</button>
            <input ref={inputRef} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()}
              placeholder={editing ? 'Change your message...' : 'Type a message...'} disabled={!active} style={{ flex: 1, minWidth: 0, padding: '0.75rem 1rem' }} />
            <button className="es-btn on" onClick={send} disabled={!active}>{editing ? 'Save' : 'Send'}</button>
          </div>
        </div>
      </div>
    </div>
  )
  return embedded ? page : <DashboardLayout role={role}>{page}</DashboardLayout>
}
