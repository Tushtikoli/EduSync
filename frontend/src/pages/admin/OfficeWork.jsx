import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../../services/api'
import { Page, Btn, Modal, Field, Notice, useLoad, card, C, inputStyle, errMsg } from '../../components/admin/ui'

const COLS = [['todo', 'To do', C.pink], ['doing', 'Doing', C.yellow], ['done', 'Done', C.teal]]
const EMPTY = { title: '', description: '', assigned_to: '', due_date: '' }

export default function OfficeWork() {
  const loc = useLocation()
  const { data, error, reload, setError } = useLoad(() => api.get('/admin/tasks'))
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  useEffect(() => { if (new URLSearchParams(loc.search).get('add') === '1') setOpen(true) }, [loc.search, loc.key])

  const save = (e) => {
    e.preventDefault()
    api.post('/admin/tasks', { ...form, description: form.description || null,
      assigned_to: form.assigned_to || null, due_date: form.due_date || null })
      .then(() => { setOpen(false); setForm(EMPTY); reload() }).catch((err) => setError(errMsg(err)))
  }
  const move = (id, status) => api.patch(`/admin/tasks/${id}`, { status }).then(reload).catch((e) => setError(errMsg(e)))
  const tasks = data || []

  return (
    <Page title="Office Work" sub="Day to day office tasks" action={<Btn onClick={() => setOpen(true)}>+ Add Task</Btn>}>
      <Notice>{error}</Notice>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {COLS.map(([key, title, color]) => (
          <div key={key}>
            <div style={{ background: color, border: `2.5px solid ${C.ink}`, borderRadius: 12,
              padding: '6px 12px', fontWeight: 800, marginBottom: 10, color: C.ink }}>
              {title} ({tasks.filter((t) => t.status === key).length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {tasks.filter((t) => t.status === key).map((t) => (
                <div key={t.id} style={{ ...card, padding: '0.9rem' }}>
                  <b style={{ color: C.ink }}>{t.title}</b>
                  {t.description && <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>{t.description}</p>}
                  <p style={{ margin: '4px 0 8px', fontSize: '0.78rem', color: '#5b5680' }}>
                    {t.assigned_to ? `For: ${t.assigned_to}` : 'Not assigned'}{t.due_date ? ` - due ${t.due_date}` : ''}
                  </p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {COLS.filter(([k]) => k !== key).map(([k, label]) => (
                      <Btn key={k} small kind="plain" onClick={() => move(t.id, k)}>{label}</Btn>
                    ))}
                    <Btn small kind="danger" onClick={() => {
                      if (window.confirm('Delete this task?'))
                        api.delete(`/admin/tasks/${t.id}`).then(reload).catch((e) => setError(errMsg(e)))
                    }}>Delete</Btn>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {open && (
        <Modal title="Add Task" onClose={() => setOpen(false)}>
          <form onSubmit={save}>
            <Field label="Task"><input required minLength={2} style={inputStyle} value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Details"><textarea rows={3} style={inputStyle} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="Assigned to"><input style={inputStyle} value={form.assigned_to}
              onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} /></Field>
            <Field label="Due date"><input type="date" style={inputStyle} value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field>
            <Btn type="submit">Save</Btn>
          </form>
        </Modal>
      )}
    </Page>
  )
}
