import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../../services/api'
import { Page, Btn, Modal, Field, Notice, useLoad, card, C, inputStyle, errMsg } from '../../components/admin/ui'

const EMPTY = { name: '', head_name: '', description: '' }

export default function Departments() {
  const loc = useLocation()
  const { data, error, reload, setError } = useLoad(() => api.get('/admin/departments'))
  const [edit, setEdit] = useState(null) // null | 'new' | department object
  const [form, setForm] = useState(EMPTY)

  const openNew = () => { setForm(EMPTY); setEdit('new') }
  useEffect(() => { if (new URLSearchParams(loc.search).get('add') === '1') openNew() }, [loc.search, loc.key])

  const save = (e) => {
    e.preventDefault()
    const body = { name: form.name, head_name: form.head_name || null, description: form.description || null }
    const p = edit === 'new' ? api.post('/admin/departments', body) : api.patch(`/admin/departments/${edit.id}`, body)
    p.then(() => { setEdit(null); reload() }).catch((err) => setError(errMsg(err)))
  }

  return (
    <Page title="Departments" sub="Departments and their heads" action={<Btn onClick={openNew}>+ Add Department</Btn>}>
      <Notice>{error}</Notice>
      {data && data.length === 0 && <p>No departments yet. Press + Add Department.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {(data || []).map((d, i) => (
          <div key={d.id} style={{ ...card, background: [C.cream, '#fff', C.cream][i % 3] }}>
            <h3 style={{ margin: 0, color: C.ink }}>{d.name}</h3>
            <p style={{ margin: '6px 0', color: '#5b5680' }}>Head: <b>{d.head_name || 'not set'}</b></p>
            <p style={{ margin: '0 0 12px', fontSize: '0.85rem' }}>{d.description}</p>
            <div style={{ display: 'flex', gap: 6 }}>
              <Btn small kind="soft" onClick={() => { setForm({ name: d.name, head_name: d.head_name || '',
                description: d.description || '' }); setEdit(d) }}>Edit</Btn>
              <Btn small kind="danger" onClick={() => {
                if (window.confirm(`Delete ${d.name}?`))
                  api.delete(`/admin/departments/${d.id}`).then(reload).catch((e) => setError(errMsg(e)))
              }}>Delete</Btn>
            </div>
          </div>
        ))}
      </div>
      {edit && (
        <Modal title={edit === 'new' ? 'Add Department' : 'Edit Department'} onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            <Field label="Name"><input required minLength={2} style={inputStyle} value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Head of department"><input style={inputStyle} value={form.head_name}
              onChange={(e) => setForm({ ...form, head_name: e.target.value })} /></Field>
            <Field label="Description"><textarea rows={3} style={inputStyle} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Btn type="submit">Save</Btn>
          </form>
        </Modal>
      )}
    </Page>
  )
}
