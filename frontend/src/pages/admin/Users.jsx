// Students page and Teachers page (same code, role decides which one)
import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../../services/api'
import { Page, Btn, Modal, Field, Table, Td, Pill, Notice, inputStyle, errMsg } from '../../components/admin/ui'

export default function Users({ role }) {
  const label = role === 'student' ? 'Student' : 'Teacher'
  const loc = useLocation()
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })

  useEffect(() => { if (new URLSearchParams(loc.search).get('add') === '1') setOpen(true) }, [loc.search, loc.key])

  const load = () =>
    api.get('/admin/users', { params: { role, search: search || undefined, limit: 100 } })
      .then((r) => { setRows(r.data.items); setTotal(r.data.total); setError('') })
      .catch((e) => setError(errMsg(e)))

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [role, search])

  const act = (p) => p.then(load).catch((e) => setError(errMsg(e)))

  const create = (e) => {
    e.preventDefault()
    api.post('/admin/users', { ...form, role })
      .then(() => { setOpen(false); setForm({ full_name: '', email: '', password: '' }); load() })
      .catch((err) => setError(errMsg(err)))
  }

  return (
    <Page title={`${label}s`} sub={`${total} ${label.toLowerCase()}s in the system`}
      action={<Btn onClick={() => setOpen(true)}>+ Add {label}</Btn>}>
      <Notice>{error}</Notice>
      <input style={{ ...inputStyle, maxWidth: 360, marginBottom: 14 }} placeholder="Search name or email"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      <Table heads={['Name', 'Email', 'Status', 'Role', 'Joined', 'Actions']}
        empty={rows.length === 0 ? `No ${label.toLowerCase()}s found.` : ''}>
        {rows.map((u) => (
          <tr key={u.id}>
            <Td><b>{u.full_name}</b></Td>
            <Td>{u.email}</Td>
            <Td><Pill text={u.is_active ? 'active' : 'off'} /></Td>
            <Td>
              <select value={u.role} style={{ ...inputStyle, padding: '4px 8px', width: 110 }}
                onChange={(e) => act(api.patch(`/admin/users/${u.id}`, { role: e.target.value }))}>
                <option value="student">student</option>
                <option value="teacher">teacher</option>
                <option value="admin">admin</option>
              </select>
            </Td>
            <Td>{u.created_at ? u.created_at.slice(0, 10) : ''}</Td>
            <Td>
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn small kind="soft"
                  onClick={() => act(api.patch(`/admin/users/${u.id}`, { is_active: !u.is_active }))}>
                  {u.is_active ? 'Turn off' : 'Turn on'}
                </Btn>
                <Btn small kind="danger" onClick={() => {
                  if (window.confirm(`Delete ${u.full_name}? This cannot be undone.`))
                    act(api.delete(`/admin/users/${u.id}`))
                }}>Delete</Btn>
              </div>
            </Td>
          </tr>
        ))}
      </Table>

      {open && (
        <Modal title={`Add ${label}`} onClose={() => setOpen(false)}>
          <form onSubmit={create}>
            <Field label="Full name"><input required minLength={2} style={inputStyle} value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            <Field label="Email"><input required type="email" style={inputStyle} value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Password (min 8)"><input required minLength={8} type="password" style={inputStyle}
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            <Btn type="submit">Save</Btn>
          </form>
        </Modal>
      )}
    </Page>
  )
}
