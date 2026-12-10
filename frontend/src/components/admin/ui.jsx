// EduSync admin - small shared UI pieces (same look as the rest of the app)
import { useEffect, useState, useCallback } from 'react'
import DashboardLayout from '../../layouts/DashboardLayout'

export const C = {
  ink: '#1B1340', purple: '#6C4DFF', yellow: '#FFC83D', teal: '#27D3C3',
  pink: '#FF9E9E', lav: '#D4CCFF', lime: '#C6F432', cream: '#FFF9EE',
}

export const card = {
  background: 'white', border: `2.5px solid ${C.ink}`, borderRadius: 18,
  padding: '1.25rem', boxShadow: `4px 4px 0 ${C.ink}`,
}

export const inputStyle = {
  width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 12,
  border: `2.5px solid ${C.ink}`, fontSize: '0.95rem', background: 'white', fontFamily: 'inherit',
}

export function errMsg(e) {
  const d = e?.response?.data?.detail
  if (Array.isArray(d)) return d.map((x) => x.msg).join(', ')
  return d || e?.message || 'Something went wrong'
}

// Load data from the API. Call reload() after a change.
export function useLoad(fn, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const reload = useCallback(() => {
    setLoading(true)
    return fn()
      .then((r) => { setData(r.data); setError('') })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { reload() }, [reload])
  return { data, loading, error, reload, setError }
}

export function Page({ title, sub, action, children, role = 'admin' }) {
  return (
    <DashboardLayout role={role}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          gap: 12, flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'Fredoka, sans-serif', fontSize: '2rem', color: C.ink }}>{title}</h1>
            {sub && <p style={{ margin: '4px 0 0', color: '#5b5680' }}>{sub}</p>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </DashboardLayout>
  )
}

const KINDS = {
  primary: [C.purple, 'white'], soft: [C.yellow, C.ink], danger: [C.pink, C.ink],
  dark: ['#111', 'white'], plain: ['white', C.ink], good: [C.teal, C.ink],
}

export function Btn({ kind = 'primary', small, children, style, ...p }) {
  const [bg, fg] = KINDS[kind]
  return (
    <button {...p} style={{
      padding: small ? '5px 12px' : '10px 20px', borderRadius: 999, background: bg, color: fg,
      border: `2.5px solid ${C.ink}`, fontWeight: 700, cursor: 'pointer',
      fontSize: small ? '0.8rem' : '0.95rem', fontFamily: 'inherit', ...style,
    }}>{children}</button>
  )
}

const PILL = {
  paid: C.teal, done: C.teal, present: C.teal, resolved: C.teal, active: C.teal,
  due: C.pink, todo: C.pink, open: C.pink, absent: C.pink, overdue: C.pink, off: C.lav,
  partial: C.yellow, doing: C.yellow, in_progress: C.yellow, leave: C.yellow,
}
export function Pill({ text }) {
  return (
    <span style={{ background: PILL[text] || C.lav, border: `2px solid ${C.ink}`, borderRadius: 999,
      padding: '2px 10px', fontSize: '0.75rem', fontWeight: 700, color: C.ink, whiteSpace: 'nowrap' }}>
      {String(text).replace('_', ' ')}
    </span>
  )
}

export function Notice({ children, kind = 'error' }) {
  if (!children) return null
  return (
    <div style={{ background: kind === 'error' ? C.pink : C.teal, border: `2.5px solid ${C.ink}`,
      borderRadius: 12, padding: '10px 14px', marginBottom: 14, fontWeight: 600, color: C.ink }}>
      {children}
    </div>
  )
}

export function Table({ heads, children, empty }) {
  return (
    <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
          <thead>
            <tr style={{ background: C.lav }}>
              {heads.map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '10px 14px', fontSize: '0.8rem',
                  color: C.ink, borderBottom: `2.5px solid ${C.ink}` }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {empty && <p style={{ padding: '1rem', margin: 0, color: '#5b5680' }}>{empty}</p>}
    </div>
  )
}

export const Td = ({ children, style }) => (
  <td style={{ padding: '10px 14px', borderBottom: '1.5px solid #e7e3f7', fontSize: '0.9rem',
    color: C.ink, verticalAlign: 'middle', ...style }}>{children}</td>
)

export function Field({ label, children }) {
  return (
    <label style={{ display: 'block', marginBottom: 12 }}>
      <span style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', marginBottom: 4, color: C.ink }}>{label}</span>
      {children}
    </label>
  )
}

export function Modal({ title, onClose, children }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(27,19,64,0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ ...card, width: '100%', maxWidth: 460,
        maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontFamily: 'Fredoka, sans-serif', color: C.ink }}>{title}</h2>
          <Btn kind="plain" small onClick={onClose}>Close</Btn>
        </div>
        {children}
      </div>
    </div>
  )
}

export const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-IN')
export const todayISO = () => new Date().toLocaleDateString('en-CA')
