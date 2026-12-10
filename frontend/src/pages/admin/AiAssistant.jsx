import { useState, useRef, useEffect } from 'react'
import api from '../../services/api'
import { Page, Btn, Notice, C, card, inputStyle, errMsg } from '../../components/admin/ui'

const QUICK = [
  ['Fees due', 'List the students who have fees due or overdue. Show a table with name, fee title and balance.'],
  ['Open complaints', 'Show all open complaints. For each one give who sent it and a one line summary.'],
  ['Absent teachers', 'Which teachers are absent or on leave today? Also tell me the monthly attendance of teachers with low percent.'],
  ['Weekly summary', 'Write a short summary of the last 7 days for the principal. Use bullets.'],
  ['Write notice', 'Write a notice for students. Topic: '],
]

export default function AdminAiAssistant() {
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  const send = async (message) => {
    const m = (message ?? text).trim()
    if (!m || busy) return
    setError('')
    const history = msgs.slice(-10)
    setMsgs((x) => [...x, { role: 'user', content: m }])
    setText('')
    setBusy(true)
    try {
      const r = await api.post('/admin-ai/chat', { message: m, history })
      setMsgs((x) => [...x, { role: 'assistant', content: r.data.response }])
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const quick = (label, prompt) => {
    if (label === 'Write notice') { setText(prompt); return }
    send(prompt)
  }

  return (
    <Page title="AI Assistant" sub="Ask about fees, complaints, teachers and reports. Sync reads real campus numbers."
      action={msgs.length > 0 && <Btn kind="plain" small onClick={() => { setMsgs([]); setError('') }}>Clear chat</Btn>}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        {QUICK.map(([label, prompt]) => (
          <Btn key={label} kind="soft" small disabled={busy} onClick={() => quick(label, prompt)}>{label}</Btn>
        ))}
      </div>

      <Notice>{error}</Notice>

      <div style={{ ...card, minHeight: 320, maxHeight: '58vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {msgs.length === 0 && !busy && (
          <p style={{ color: '#5b5680', margin: 0 }}>
            Tap a button or type a question. Example: "Which students have not paid exam fees?"
          </p>
        )}
        {msgs.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%',
            background: m.role === 'user' ? C.lav : C.cream, border: `2px solid ${C.ink}`,
            borderRadius: 14, padding: '10px 14px', whiteSpace: 'pre-wrap', color: C.ink, lineHeight: 1.5,
          }}>{m.content}</div>
        ))}
        {busy && (
          <div style={{ alignSelf: 'flex-start', background: C.yellow, border: `2px solid ${C.ink}`,
            borderRadius: 14, padding: '8px 14px', fontWeight: 700, color: C.ink }}>Sync is thinking...</div>
        )}
        <div ref={endRef} />
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'flex-end' }}>
        <textarea rows={2} style={{ ...inputStyle, resize: 'vertical' }} value={text}
          placeholder="Ask Sync..." onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
        <Btn disabled={busy || !text.trim()} onClick={() => send()}>Send</Btn>
      </div>
    </Page>
  )
}
