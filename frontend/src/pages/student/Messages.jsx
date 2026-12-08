import { useState, useRef, useEffect } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const MAX_STRIKES = 3

const normalize = (s) => s.toLowerCase()
  .replace(/[@4]/g, 'a').replace(/[$5]/g, 's').replace(/0/g, 'o')
  .replace(/[1!|]/g, 'i').replace(/3/g, 'e')
  .replace(/[^a-z\s]/g, '').replace(/(.)\1+/g, '$1')

// English + Hindi/Marathi in English letters. Add more any time.
const FOUL_WORDS = [
  'fuck', 'fucker', 'shit', 'bitch', 'bastard', 'asshole', 'idiot', 'stupid', 'moron', 'loser', 'dumb',
  'madarchod', 'maderchod', 'bhenchod', 'behenchod', 'chutiya', 'chutiye', 'gandu',
  'bhosdike', 'bhosdi', 'harami', 'haramkhor', 'randi', 'lavda', 'kamina', 'kameena',
  'bhadva', 'bhadvi', 'zavadya', 'zavadi', 'chinal',
  'lund', 'lauda', 'bsdk', 'bkl', 'mkc',
].map(normalize)

// strong words also caught when spaced out: f u c k
const STRONG = ['fuck', 'madarchod', 'maderchod', 'bhenchod', 'behenchod', 'chutiya', 'bhosdike'].map(normalize)

const SUFFIX = ['', 's', 'y', 'ing', 'ed', 'er', 'ers', 'es']

const isFoul = (text) => {
  const n = normalize(text)
  const tokens = n.split(/\s+/).filter(Boolean)
  if (tokens.some(t => FOUL_WORDS.some(w => SUFFIX.some(s => t === w + s)))) return true
  const compact = n.replace(/\s+/g, '')
  return STRONG.some(w => compact.includes(w))
}

const GREEN_WORDS = ['thank you', 'thanks', 'great work', 'well done', 'volunteer', 'helped', 'proud', 'congrats']
const isGreen = (text) => GREEN_WORDS.some(w => text.toLowerCase().includes(w))

const CONTACTS = [
  { id: 1, name: 'Aarohi Patil', role: 'Student' },
  { id: 2, name: 'Prof. Sharma', role: 'Teacher' },
  { id: 3, name: 'Diya Mehta', role: 'Student' },
  { id: 4, name: 'Coding Club', role: 'Group' },
]
const START = {
  1: [{ from: 'them', text: 'Did you finish the DS assignment?' }],
  2: [{ from: 'them', text: 'Please submit attendance notes by Friday.' }],
  3: [],
  4: [{ from: 'them', text: 'Hackathon volunteers needed this Saturday.' }],
}

const RED = '#ff6b6b'
const GREEN = '#4cc9a0'
const KEY = 'edusync_chat_moderation_' + (localStorage.getItem('full_name') || 'user')

const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || { strikes: 0, green: 0 } }
  catch { return { strikes: 0, green: 0 } }
}
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* ignore */ } }

export default function Messages() {
  const [active, setActive] = useState(CONTACTS[0].id)
  const [chats, setChats] = useState(START)
  const [text, setText] = useState('')
  const [mod, setMod] = useState(load)
  const [notice, setNotice] = useState(null)
  const endRef = useRef(null)

  const msgs = chats[active] || []
  const contact = CONTACTS.find(c => c.id === active)
  const banned = mod.strikes >= MAX_STRIKES
  const score = mod.green - mod.strikes

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length, active])

  const update = (next) => { setMod(next); save(next) }

  const send = () => {
    const t = text.trim()
    if (!t) return

    if (isFoul(t)) {
      const strikes = mod.strikes + 1
      update({ ...mod, strikes })
      setText('')
      if (strikes >= MAX_STRIKES) {
        // Later: api.post('/flags/report', { student, strikes }) -> HOD and Admin
        setNotice({ text: 'Red flag 3 of 3. Message not sent. A report went to your HOD and Admin.' })
      } else {
        setNotice({ text: `Message blocked: foul language is not allowed. Red flag ${strikes} of ${MAX_STRIKES}.` })
      }
      return
    }

    const green = isGreen(t)
    setChats(c => ({ ...c, [active]: [...(c[active] || []), { from: 'me', text: t, green }] }))
    if (green) update({ ...mod, green: mod.green + 1 })
    setText('')
    setNotice(null)
  }

  const demoUnlock = () => { update({ strikes: 0, green: mod.green }); setNotice(null) }

  const pill = (color, label) => (
    <span style={{ padding: '0.4rem 1rem', borderRadius: '999px', fontWeight: 800, fontSize: '0.8rem', color, background: `${color}18`, border: `1px solid ${color}50` }}>
      {label}
    </span>
  )

  if (banned) {
    return (
      <DashboardLayout role="student">
        <div style={{ maxWidth: '560px', margin: '4rem auto', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: RED, margin: 0 }}>Messaging suspended</h1>
          <p style={{ color: '#1a1a2e', margin: '1rem 0 0.5rem', fontWeight: 600 }}>
            You used foul language {MAX_STRIKES} times. Score: {score}.
          </p>
          <p style={{ color: '#8898aa', margin: 0 }}>
            Meet your teacher, HOD or admin and give an apology. Your account opens again after they approve it.
          </p>
          <button onClick={demoUnlock} style={{ marginTop: '2rem', padding: '0.7rem 1.4rem', borderRadius: '12px', border: '1px dashed #8898aa', background: 'transparent', color: '#8898aa', cursor: 'pointer', fontWeight: 700 }}>
            Demo only: admin unlock
          </button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e', margin: 0 }}>Messages</h1>
            <p style={{ color: '#8898aa', margin: '0.25rem 0 0' }}>Private chat. End-to-end encryption comes with the backend.</p>
          </div>
          {pill(score < 0 ? RED : GREEN, `Score: ${score}`)}
          {pill(GREEN, `Green: ${mod.green}`)}
          {pill(RED, `Red: ${mod.strikes} of ${MAX_STRIKES}`)}
        </div>

        <div style={{ display: 'flex', gap: '1rem', height: '66vh', minHeight: '420px' }}>
          <div style={{ width: '260px', background: 'rgba(255,255,255,0.8)', borderRadius: '20px', padding: '0.75rem', overflowY: 'auto', boxShadow: '0 4px 14px rgba(176,196,222,0.25)' }}>
            {CONTACTS.map(c => (
              <div key={c.id} onClick={() => setActive(c.id)} style={{
                padding: '0.8rem 1rem', borderRadius: '14px', cursor: 'pointer', marginBottom: '0.3rem',
                background: active === c.id ? 'linear-gradient(135deg, #ff8c69, #ffb347)' : 'transparent',
                color: active === c.id ? 'white' : '#1a1a2e',
              }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem' }}>{c.name}</p>
                <p style={{ margin: 0, fontSize: '0.72rem', opacity: 0.75 }}>{c.role}</p>
              </div>
            ))}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'rgba(255,255,255,0.8)', borderRadius: '20px', boxShadow: '0 4px 14px rgba(176,196,222,0.25)', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(176,196,222,0.4)', fontWeight: 800, color: '#1a1a2e' }}>
              {contact.name}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {msgs.length === 0 && <p style={{ color: '#8898aa' }}>No messages yet. Say hello.</p>}
              {msgs.map((m, i) => (
                <div key={i} style={{ alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start', maxWidth: '70%' }}>
                  <div style={{
                    padding: '0.65rem 1rem', borderRadius: '16px', fontSize: '0.9rem',
                    background: m.from === 'me' ? 'linear-gradient(135deg, #ff8c69, #ffb347)' : '#eef2f8',
                    color: m.from === 'me' ? 'white' : '#1a1a2e',
                  }}>{m.text}</div>
                  {m.green && <p style={{ margin: '0.2rem 0 0', fontSize: '0.7rem', fontWeight: 800, color: GREEN, textAlign: 'right' }}>Green flag: good work</p>}
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {notice && (
              <div style={{ padding: '0.7rem 1.25rem', background: `${RED}15`, color: RED, fontWeight: 700, fontSize: '0.85rem', borderTop: `1px solid ${RED}40` }}>
                {notice.text}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', padding: '0.9rem 1.25rem', borderTop: '1px solid rgba(176,196,222,0.4)' }}>
              <input
                value={text} onChange={e => setText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
                placeholder="Type a message..."
                style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: '14px', border: '1px solid rgba(176,196,222,0.7)', outline: 'none', fontSize: '0.9rem', color: '#1a1a2e' }}
              />
              <button onClick={send} style={{ padding: '0 1.4rem', borderRadius: '14px', border: 'none', cursor: 'pointer', color: 'white', fontWeight: 800, background: 'linear-gradient(135deg, #ff8c69, #ffb347)' }}>
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}