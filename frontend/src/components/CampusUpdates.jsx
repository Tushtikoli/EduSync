import { useState, useEffect, useRef } from 'react'
import api from '../services/api'
import { parseUtc, errText } from '../utils/dates'

// Campus Updates: photo + short note. 24 hours or permanent.
// One strip for student and teacher dashboards. Tap + to post, tap a circle to open.

const INK = '#1B1340'
const LIME = '#C6F432'
const SUN = '#FFC83D'
const LILAC = '#D4CCFF'
const CORAL = '#FF9E9E'
const FONT = "'Fredoka', 'Poppins', sans-serif"
const BASE = ((api.defaults && api.defaults.baseURL) || 'http://localhost:8000').replace(/\/$/, '')
const MAX_MB = 5

const imgUrl = (u) => (/^https?:/.test(u) ? u : BASE + u)

function timeLeft(u) {
  if (u.permanent || !u.expires_at) return 'Permanent'
  const end = parseUtc(u.expires_at)
  if (!end) return '24 hours'
  const mins = Math.max(0, Math.round((end - new Date()) / 60000))
  return mins >= 60 ? `${Math.floor(mins / 60)}h left` : `${mins}m left`
}

const chip = (bg) => ({
  display: 'inline-block', padding: '3px 12px', borderRadius: 999, border: `2px solid ${INK}`,
  background: bg, color: INK, fontWeight: 700, fontSize: '0.78rem',
})
const solidBtn = (bg) => ({
  padding: '10px 22px', borderRadius: 999, border: `2.5px solid ${INK}`, background: bg, color: INK,
  fontFamily: FONT, fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer', boxShadow: `3px 3px 0 ${INK}`,
})
const fieldStyle = {
  width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: 14, border: `2.5px solid ${INK}`,
  background: '#fff', fontFamily: FONT, fontSize: '0.95rem', color: INK,
}

export default function CampusUpdates() {
  const [items, setItems] = useState([])
  const [err, setErr] = useState('')
  const [view, setView] = useState(null)        // index of the open update, or null
  const [adding, setAdding] = useState(false)

  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [caption, setCaption] = useState('')
  const [eventTitle, setEventTitle] = useState('')
  const [permanent, setPermanent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formErr, setFormErr] = useState('')
  const fileRef = useRef(null)

  const load = () =>
    api.get('/updates')
      .then((r) => { setItems(Array.isArray(r.data) ? r.data : []); setErr('') })
      .catch(() => setErr('Cannot load updates.'))

  useEffect(() => { load() }, [])

  const closeForm = () => {
    if (preview) URL.revokeObjectURL(preview)
    setAdding(false); setFile(null); setPreview(''); setCaption(''); setEventTitle('')
    setPermanent(false); setFormErr(''); setBusy(false)
  }

  // Esc closes, arrows move in the viewer
  useEffect(() => {
    if (view === null && !adding) return
    const onKey = (e) => {
      if (e.key === 'Escape') { view !== null ? setView(null) : closeForm() }
      else if (view !== null && e.key === 'ArrowRight') setView((v) => (v + 1 < items.length ? v + 1 : v))
      else if (view !== null && e.key === 'ArrowLeft') setView((v) => (v > 0 ? v - 1 : v))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pickFile = (e) => {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { setFormErr('Use a JPG, PNG, WEBP or GIF photo.'); return }
    if (f.size > MAX_MB * 1024 * 1024) { setFormErr(`Photo too big. Max ${MAX_MB} MB.`); return }
    if (preview) URL.revokeObjectURL(preview)
    setFile(f); setPreview(URL.createObjectURL(f)); setFormErr('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!file) { setFormErr('Choose a photo first.'); return }
    if (!caption.trim()) { setFormErr('Write a short description.'); return }
    setBusy(true); setFormErr('')
    const fd = new FormData()
    fd.append('image', file)
    fd.append('caption', caption.trim())
    fd.append('permanent', permanent ? 'true' : 'false')
    if (eventTitle.trim()) fd.append('event_title', eventTitle.trim())
    try {
      const r = await api.post('/updates', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setItems((l) => [r.data, ...l])
      closeForm()
    } catch (er) {
      setFormErr('Could not post. ' + errText(er))
      setBusy(false)
    }
  }

  const remove = async (u) => {
    if (!window.confirm('Delete this update?')) return
    try {
      await api.delete('/updates/' + u.id)
      setItems((l) => l.filter((x) => x.id !== u.id))
      setView(null)
    } catch (er) {
      setErr('Delete failed. ' + errText(er))
    }
  }

  const cur = view !== null ? items[view] : null

  return (
    <div style={{ fontFamily: FONT, color: INK, marginBottom: 28 }}>
      {err && <p style={{ color: '#d6402f', fontWeight: 700 }}>{err}</p>}

      <div style={{ display: 'flex', gap: 16, overflowX: 'auto', padding: '4px 6px 14px' }}>
        <div style={{ flex: '0 0 auto', width: 84, textAlign: 'center' }}>
          <button onClick={() => setAdding(true)} aria-label="Add a campus update" style={{
            width: 74, height: 74, borderRadius: '50%', border: `2.5px solid ${INK}`, background: LILAC,
            boxShadow: `3px 3px 0 ${INK}`, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: INK, cursor: 'pointer', lineHeight: 1,
          }}>+</button>
          <div style={{ marginTop: 8, fontSize: '0.8rem', fontWeight: 600 }}>Add update</div>
        </div>

        {items.map((u, i) => (
          <div key={u.id} style={{ flex: '0 0 auto', width: 84, textAlign: 'center' }}>
            <button onClick={() => setView(i)} aria-label={`Open update by ${u.author_name}`} style={{
              width: 74, height: 74, borderRadius: '50%', padding: 4, boxSizing: 'border-box', cursor: 'pointer',
              border: `2.5px solid ${INK}`, background: u.permanent ? SUN : LIME, boxShadow: `3px 3px 0 ${INK}`,
            }}>
              <img src={imgUrl(u.image_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', border: `2px solid ${INK}`, display: 'block' }} />
            </button>
            <div style={{ marginTop: 8, fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {u.author_name.split(' ')[0]}
            </div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: '0.78rem', opacity: 0.7, padding: '0 6px' }}>
        Green ring stays 24 hours. Yellow ring stays forever.
      </div>
      {!err && items.length === 0 && (
        <p style={{ margin: '10px 6px 0', fontWeight: 600 }}>No updates yet. Tap + to share the first one.</p>
      )}

      {/* ---- viewer ---- */}
      {cur && (
        <div onClick={() => setView(null)} style={{
          position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(27,19,64,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Campus update" style={{
            width: '100%', maxWidth: 440, maxHeight: '94vh', overflowY: 'auto', background: '#fff',
            border: `2.5px solid ${INK}`, borderRadius: 24, boxShadow: `6px 6px 0 ${INK}`,
          }}>
            <div style={{ background: INK, textAlign: 'center' }}>
              <img src={imgUrl(cur.image_url)} alt={cur.caption} style={{ maxWidth: '100%', maxHeight: '56vh', objectFit: 'contain', display: 'block', margin: '0 auto' }} />
            </div>
            <div style={{ padding: '16px 20px 20px' }}>
              <p style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{cur.caption}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <span style={chip(LILAC)}>{cur.author_name}, {cur.author_role}</span>
                {cur.event_title && <span style={chip(CORAL)}>{cur.event_title}</span>}
                <span style={chip(cur.permanent ? SUN : LIME)}>{timeLeft(cur)}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <button onClick={() => setView(view - 1)} disabled={view === 0} aria-label="Previous update"
                  style={{ ...solidBtn('#fff'), padding: '8px 16px', opacity: view === 0 ? 0.4 : 1 }}>&lsaquo;</button>
                <button onClick={() => setView(view + 1)} disabled={view + 1 >= items.length} aria-label="Next update"
                  style={{ ...solidBtn('#fff'), padding: '8px 16px', opacity: view + 1 >= items.length ? 0.4 : 1 }}>&rsaquo;</button>
                <span style={{ flex: 1 }} />
                {cur.can_delete && <button onClick={() => remove(cur)} style={solidBtn(CORAL)}>Delete</button>}
                <button onClick={() => setView(null)} style={solidBtn(LIME)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---- add form ---- */}
      {adding && (
        <div onClick={closeForm} style={{
          position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(27,19,64,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{
            width: '100%', maxWidth: 440, maxHeight: '94vh', overflowY: 'auto', background: SUN, padding: 20,
            border: `2.5px solid ${INK}`, borderRadius: 24, boxShadow: `6px 6px 0 ${INK}`, display: 'grid', gap: 12,
          }}>
            <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700 }}>New campus update</h3>

            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickFile} style={{ display: 'none' }} />
            <button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={{
              ...solidBtn('#fff'), padding: 0, overflow: 'hidden', minHeight: 150, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {preview
                ? <img src={preview} alt="Chosen photo" style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }} />
                : <span style={{ padding: 20 }}>Choose a photo</span>}
            </button>

            <div>
              <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} rows={3}
                placeholder="What is happening on campus?" style={{ ...fieldStyle, resize: 'vertical' }} />
              <div style={{ textAlign: 'right', fontSize: '0.75rem', fontWeight: 600 }}>{caption.length} / 300</div>
            </div>

            <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} maxLength={120}
              placeholder="For an event? Type its name (optional)" style={fieldStyle} />

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => setPermanent(false)} aria-pressed={!permanent}
                style={{ ...solidBtn(!permanent ? LIME : '#fff'), flex: 1, padding: '8px 10px' }}>24 hours</button>
              <button type="button" onClick={() => setPermanent(true)} aria-pressed={permanent}
                style={{ ...solidBtn(permanent ? LIME : '#fff'), flex: 1, padding: '8px 10px' }}>Permanent</button>
            </div>

            {formErr && <p role="alert" style={{ margin: 0, fontWeight: 700, background: CORAL, border: `2px solid ${INK}`, borderRadius: 12, padding: '8px 12px' }}>{formErr}</p>}

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={closeForm} style={solidBtn('#fff')}>Cancel</button>
              <button type="submit" disabled={busy} style={{ ...solidBtn(LIME), flex: 1, opacity: busy ? 0.6 : 1 }}>{busy ? 'Posting...' : 'Post update'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
