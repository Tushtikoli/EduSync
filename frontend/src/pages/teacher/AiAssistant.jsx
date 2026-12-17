import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import DashboardLayout from '../../layouts/DashboardLayout'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const INK = '#1B1340'
const token = () => localStorage.getItem('token')

const call = async (path, method = 'GET', body) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Something went wrong')
  return data
}

const MODES = [
  { id: 'notes', label: 'Notes', tag: 'NT', bg: '#FFC83D', hint: 'Topic. Example: Normalization in DBMS for SY BSc IT' },
  { id: 'paper', label: 'Question paper', tag: 'QP', bg: '#27D3C3', hint: 'Subject, units, marks, time. Example: Python units 1 to 3, 60 marks, 2 hours' },
  { id: 'ppt', label: 'PPT outline', tag: 'PP', bg: '#D4CCFF', hint: 'Topic and slides. Example: Cloud computing, 10 slides' },
  { id: 'sort', label: 'Sort students', tag: 'SS', bg: '#C6F432' },
  { id: 'other', label: 'Other help', tag: 'OH', bg: '#FF9E9E', hint: 'Ask anything. Letter, circular, email, meeting notes, plan...' },
]


// turn markdown into clean plain text (so Word paste has no ** or | symbols)
const plain = (t) =>
  t.split('\n')
    .filter((l) => !(l.trim().startsWith('|') && /^[|\s:-]+$/.test(l)) && !/^\s*-{3,}\s*$/.test(l))
    .map((l) => {
      if (l.trim().startsWith('|')) l = l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()).join('\t')
      return l.replace(/<br\s*\/?>/g, ' / ').replace(/^#{1,6}\s*/, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/^(\s*)[-*]\s+/, '$1\u2022 ').replace(/`/g, '')
    })
    .join('\n')

const mdParts = {
  table: ({ children }) => <div style={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', margin: '8px 0' }}>{children}</table></div>,
  th: ({ children }) => <th style={{ border: `1.5px solid ${INK}`, padding: '6px 10px', background: '#FFF3C4', textAlign: 'left' }}>{children}</th>,
  td: ({ children }) => <td style={{ border: '1.5px solid #bbb', padding: '6px 10px', verticalAlign: 'top' }}>{children}</td>,
  p: ({ children }) => <p style={{ margin: '6px 0' }}>{children}</p>,
}

const box = { border: `2.5px solid ${INK}`, borderRadius: 16, padding: 18, background: 'white', marginBottom: 18, boxShadow: `4px 4px 0 ${INK}` }
const input = { padding: '9px 12px', borderRadius: 10, border: `2px solid ${INK}`, fontSize: 14 }
const btn = (bg) => ({ padding: '10px 20px', borderRadius: 999, background: bg, color: INK, border: `2.5px solid ${INK}`, fontWeight: 800, cursor: 'pointer' })
const th = { padding: '10px 8px', textAlign: 'left', borderBottom: `2.5px solid ${INK}`, background: '#FFF3C4', whiteSpace: 'nowrap' }
const td = { padding: '8px', borderBottom: '1px solid #eee' }

export default function TeacherAiAssistant() {
  const [mode, setMode] = useState('notes')
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(-1)
  const [dl, setDl] = useState('')
  const endRef = useRef(null)

  // sort mode
  const [sheets, setSheets] = useState([])
  const [sheetId, setSheetId] = useState('')
  const [rank, setRank] = useState(null)
  const [filter, setFilter] = useState('all')

  const current = MODES.find((m) => m.id === mode)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])
  useEffect(() => {
    call('/results/teacher/sheets').then(setSheets).catch(() => {})
  }, [])

  const pick = (id) => { setMode(id); setMessages([]); setErr(''); setText('') }

  const send = async () => {
    const msg = text.trim()
    if (!msg || busy) return
    const history = messages
    setMessages([...messages, { role: 'user', content: msg }])
    setText(''); setErr(''); setBusy(true)
    try {
      const r = await call('/teacher-ai/chat', 'POST', { mode, message: msg, history })
      setMessages((m) => [...m, { role: 'assistant', content: r.response }])
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  const copy = (i, t) => {
    navigator.clipboard.writeText(plain(t)).then(() => { setCopied(i); setTimeout(() => setCopied(-1), 1500) })
  }

  const download = async (kind, content) => {
    setDl(kind); setErr('')
    try {
      const res = await fetch(API + '/teacher-ai/' + kind, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
        body: JSON.stringify({ content, title: current.label }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(typeof d.detail === 'string' ? d.detail : 'Download failed')
      }
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = 'EduSync-' + current.label.replace(/\s+/g, '-') + (kind === 'ppt' ? '.pptx' : '.docx')
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) { setErr(e.message) }
    setDl('')
  }

  const showRank = async () => {
    if (!sheetId) return setErr('Pick an exam first.')
    setErr('')
    try { setRank(await call('/teacher-ai/rank/' + sheetId)) } catch (e) { setErr(e.message) }
  }

  const list = rank ? rank.students.filter((s) => filter === 'all' || (filter === 'pass' ? s.status === 'Pass' : s.status === 'KT')) : []
  const medal = (n) => (n === 1 ? '🥇' : n === 2 ? '🥈' : n === 3 ? '🥉' : n)

  return (
    <DashboardLayout role="teacher">
      <div>
        <h1 style={{ fontFamily: 'Fredoka, sans-serif', color: INK, marginBottom: 6 }}>AI Assistant</h1>
        <p style={{ marginTop: 0 }}>Pick a tool. Type what you need.</p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
          {MODES.map((m) => (
            <button key={m.id} onClick={() => pick(m.id)}
              style={{ ...btn(m.bg), boxShadow: mode === m.id ? `4px 4px 0 ${INK}` : 'none', transform: mode === m.id ? 'translateY(-2px)' : 'none', opacity: mode === m.id ? 1 : 0.75 }}>
              <span style={{ background: INK, color: 'white', borderRadius: 8, padding: '2px 6px', fontSize: 11, marginRight: 8 }}>{m.tag}</span>
              {m.label}
            </button>
          ))}
        </div>

        {err && <div style={{ ...box, background: '#FF9E9E', fontWeight: 700 }}>{err}</div>}

        {mode === 'sort' ? (
          <div style={box}>
            <b>Sort students by marks</b>
            <div style={{ display: 'flex', gap: 10, margin: '12px 0', flexWrap: 'wrap' }}>
              <select style={input} value={sheetId} onChange={(e) => setSheetId(e.target.value)}>
                <option value="">Pick exam</option>
                {sheets.map((s) => <option key={s.id} value={s.id}>{s.department} · Sem {s.semester} · {s.exam_name} ({s.status})</option>)}
              </select>
              <button style={btn('#C6F432')} onClick={showRank}>Show ranking</button>
            </div>
            {!sheets.length && <small>No exam yet. Make one in the Result page first.</small>}

            {rank && (
              <>
                <div style={{ display: 'flex', gap: 8, margin: '8px 0 12px', flexWrap: 'wrap' }}>
                  {[['all', 'All'], ['pass', 'Pass'], ['kt', 'KT']].map(([k, l]) => (
                    <button key={k} onClick={() => setFilter(k)} style={{ ...btn(filter === k ? '#FFC83D' : 'white'), padding: '6px 16px' }}>{l}</button>
                  ))}
                  <span style={{ alignSelf: 'center' }}>
                    {rank.students.length} students · Pass {rank.students.filter((s) => s.status === 'Pass').length} · KT {rank.students.filter((s) => s.status === 'KT').length}
                  </span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                    <thead><tr><th style={th}>Rank</th><th style={th}>Student</th><th style={th}>Total</th><th style={th}>%</th><th style={th}>Result</th></tr></thead>
                    <tbody>
                      {list.map((s) => (
                        <tr key={s.student_id}>
                          <td style={{ ...td, fontWeight: 800, fontSize: 18 }}>{medal(s.rank)}</td>
                          <td style={td}><b>{s.name}</b><br /><small>{s.email}</small></td>
                          <td style={td}>{s.total}/{s.max_total}</td>
                          <td style={td}><b>{s.percentage}</b></td>
                          <td style={td}>
                            <span style={{ background: s.status === 'Pass' ? '#C6F432' : '#FF9E9E', border: `2px solid ${INK}`, borderRadius: 999, padding: '3px 12px', fontWeight: 800, fontSize: 13 }}>
                              {s.status === 'Pass' ? 'PASS' : `KT (${s.kt_count})`}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!list.length && <p>No student in this filter.</p>}
              </>
            )}
          </div>
        ) : (
          <div style={box}>
            <div style={{ minHeight: 120, maxHeight: 460, overflowY: 'auto', marginBottom: 14 }}>
              {!messages.length && <p style={{ color: '#777' }}>{current.hint}</p>}
              {messages.map((m, i) => (
                <div key={i} style={{ marginBottom: 14, display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ maxWidth: '88%', padding: '12px 16px', borderRadius: 16, border: `2px solid ${INK}`, background: m.role === 'user' ? '#FFF3C4' : '#F4F1FF', whiteSpace: m.role === 'user' ? 'pre-wrap' : 'normal', lineHeight: 1.5 }}>
                    {m.role === 'user' ? m.content : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdParts}>{m.content.replace(/<br\s*\/?>/gi, " ")}</ReactMarkdown>
                    )}
                    {m.role === 'assistant' && (
                      <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button style={{ ...btn('#C6F432'), padding: '4px 14px', fontSize: 13 }} onClick={() => copy(i, m.content)}>{copied === i ? 'Copied!' : 'Copy'}</button>
                        <button style={{ ...btn('#D4CCFF'), padding: '4px 14px', fontSize: 13 }} disabled={!!dl} onClick={() => download('docx', m.content)}>{dl === 'docx' ? 'Making...' : 'Download Word'}</button>
                        {mode === 'ppt' && (
                          <button style={{ ...btn('#FFC83D'), padding: '4px 14px', fontSize: 13 }} disabled={!!dl} onClick={() => download('ppt', m.content)}>{dl === 'ppt' ? 'Making PPT...' : 'Download PPT'}</button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {busy && <p style={{ fontWeight: 700 }}>Sync is writing...</p>}
              <div ref={endRef} />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <textarea rows={2} style={{ ...input, flex: 1, resize: 'vertical' }} placeholder={current.hint} value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
              <button style={btn(current.bg)} disabled={busy} onClick={send}>{busy ? '...' : 'Send'}</button>
            </div>
            <small>Enter = send. Shift+Enter = new line.</small>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
