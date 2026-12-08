import { useState, useMemo } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

const SUBJECTS = ['All', 'Data Structures', 'Web Technology', 'Database Management', 'Software Engineering', 'Python Programming']

const MATERIALS = [
  { id: 1, title: 'Linked List Notes', subject: 'Data Structures', type: 'PDF', size: '1.2 MB', by: 'Prof. Sharma' },
  { id: 2, title: 'Trees and Graphs Slides', subject: 'Data Structures', type: 'PPT', size: '3.4 MB', by: 'Prof. Sharma' },
  { id: 3, title: 'React Basics Guide', subject: 'Web Technology', type: 'PDF', size: '2.1 MB', by: 'Prof. Iyer' },
  { id: 4, title: 'HTML and CSS Cheatsheet', subject: 'Web Technology', type: 'PDF', size: '0.6 MB', by: 'Prof. Iyer' },
  { id: 5, title: 'SQL Joins Explained', subject: 'Database Management', type: 'PDF', size: '1.8 MB', by: 'Prof. Deshmukh' },
  { id: 6, title: 'ER Diagram Practice', subject: 'Database Management', type: 'DOC', size: '0.9 MB', by: 'Prof. Deshmukh' },
  { id: 7, title: 'SDLC Models', subject: 'Software Engineering', type: 'PPT', size: '2.7 MB', by: 'Prof. Nair' },
  { id: 8, title: 'Python Functions Notes', subject: 'Python Programming', type: 'PDF', size: '1.1 MB', by: 'Prof. Khan' },
]

const TYPE_COLOR = { PDF: '#ff6b6b', PPT: '#ffb347', DOC: '#6c9bff' }

export default function StudyMaterial() {
  const [subject, setSubject] = useState('All')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')

  const list = useMemo(() => MATERIALS.filter(m =>
    (subject === 'All' || m.subject === subject) &&
    m.title.toLowerCase().includes(query.toLowerCase())
  ), [subject, query])

  const download = (m) => {
    // Later: window.open(`${API_URL}/materials/${m.id}/download`)
    setToast(`Downloading ${m.title}...`)
    setTimeout(() => setToast(''), 2500)
  }

  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e' }}>Study Material 📚</h1>
        <p style={{ color: '#8898aa', margin: '0.25rem 0 1.25rem' }}>Notes, slides and guides from your teachers</p>

        <input
          value={query} onChange={e => setQuery(e.target.value)} placeholder="Search material..."
          style={{
            width: '100%', padding: '0.8rem 1.1rem', borderRadius: '14px', marginBottom: '1rem',
            border: '1px solid rgba(176,196,222,0.7)', background: 'rgba(255,255,255,0.85)',
            outline: 'none', fontSize: '0.9rem', color: '#1a1a2e', boxSizing: 'border-box',
          }}
        />

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          {SUBJECTS.map(s => (
            <button key={s} onClick={() => setSubject(s)} style={{
              padding: '0.45rem 1rem', borderRadius: '999px', cursor: 'pointer', fontWeight: 700, fontSize: '0.8rem',
              border: 'none', color: subject === s ? 'white' : '#8898aa',
              background: subject === s ? 'linear-gradient(135deg, #ff8c69, #ffb347)' : 'rgba(255,255,255,0.8)',
            }}>{s}</button>
          ))}
        </div>

        {list.length === 0 && <p style={{ color: '#8898aa' }}>No material found.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {list.map(m => (
            <div key={m.id} style={{
              background: 'rgba(255,255,255,0.8)', borderRadius: '20px', padding: '1.25rem',
              borderTop: `4px solid ${TYPE_COLOR[m.type]}`, boxShadow: '0 4px 14px rgba(176,196,222,0.25)',
            }}>
              <span style={{
                fontSize: '0.7rem', fontWeight: 800, padding: '0.2rem 0.7rem', borderRadius: '999px',
                color: TYPE_COLOR[m.type], background: `${TYPE_COLOR[m.type]}20`,
              }}>{m.type}</span>
              <h3 style={{ margin: '0.7rem 0 0.2rem', fontSize: '1rem', fontWeight: 800, color: '#1a1a2e' }}>{m.title}</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#8898aa' }}>{m.subject}</p>
              <p style={{ margin: '0.2rem 0 1rem', fontSize: '0.75rem', color: '#8898aa' }}>{m.by} · {m.size}</p>
              <button onClick={() => download(m)} style={{
                width: '100%', padding: '0.6rem', borderRadius: '12px', border: 'none', cursor: 'pointer',
                color: 'white', fontWeight: 800, background: 'linear-gradient(135deg, #ff8c69, #ffb347)',
              }}>Download</button>
            </div>
          ))}
        </div>
      </div>

      {toast && (
        <div style={{
          position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
          background: '#1a1a2e', color: 'white', padding: '0.8rem 1.5rem',
          borderRadius: '14px', fontWeight: 700, fontSize: '0.85rem', zIndex: 50,
        }}>{toast}</div>
      )}
    </DashboardLayout>
  )
}