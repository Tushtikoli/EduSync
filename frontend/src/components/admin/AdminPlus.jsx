// Floating "+" button for admin. Opens a quick-add menu on every admin page.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { C } from './ui'

const ITEMS = [
  ['Add Student', '/admin/students?add=1'],
  ['Add Teacher', '/admin/teachers?add=1'],
  ['Add Department', '/admin/departments?add=1'],
  ['Add Fee', '/admin/fees?add=1'],
  ['Add Office Task', '/admin/office?add=1'],
]

export default function AdminPlus() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <div style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 150 }}>
      {open && (
        <div style={{ position: 'absolute', right: 0, bottom: 68, background: 'white',
          border: `2.5px solid ${C.ink}`, borderRadius: 16, boxShadow: `4px 4px 0 ${C.ink}`,
          padding: 8, minWidth: 190 }}>
          {ITEMS.map(([label, path]) => (
            <button key={path} onClick={() => { setOpen(false); navigate(path) }}
              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px',
                background: 'transparent', border: 'none', fontWeight: 700, color: C.ink,
                cursor: 'pointer', borderRadius: 10, fontFamily: 'inherit' }}>
              {label}
            </button>
          ))}
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-label="Quick add"
        style={{ width: 56, height: 56, borderRadius: '50%', background: C.purple, color: 'white',
          border: `2.5px solid ${C.ink}`, boxShadow: `3px 3px 0 ${C.ink}`, fontSize: '2rem',
          lineHeight: 1, cursor: 'pointer', transform: open ? 'rotate(45deg)' : 'none',
          transition: 'transform .15s' }}>+</button>
    </div>
  )
}
