// Students and teachers send a complaint and read the admin reply
import { useState } from 'react'
import api from '../services/api'
import { Page, Btn, Field, Pill, Notice, useLoad, card, inputStyle, errMsg } from '../components/admin/ui'

export default function SendComplaint({ role }) {
  const { data, error, reload, setError } = useLoad(() => api.get('/complaints/mine'))
  const [form, setForm] = useState({ title: '', body: '' })
  const [sent, setSent] = useState('')
  const [busy, setBusy] = useState(false)

  const send = (e) => {
    e.preventDefault()
    setBusy(true)
    setSent('')
    api.post('/complaints', form)
      .then(() => { setForm({ title: '', body: '' }); setSent('Complaint sent.'); reload() })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setBusy(false))
  }

  return (
    <Page role={role} title="Complaints" sub="Tell the office what is wrong">
      <Notice>{error}</Notice>
      <Notice kind="ok">{sent}</Notice>
      <form onSubmit={send} style={{ ...card, maxWidth: 600, marginBottom: 20 }}>
        <Field label="Title"><input required minLength={3} maxLength={150} style={inputStyle} value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Details"><textarea required minLength={5} maxLength={2000} rows={4} style={inputStyle}
          value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
        <Btn type="submit" disabled={busy}>Send</Btn>
      </form>
      {(data || []).map((c) => (
        <div key={c.id} style={{ ...card, maxWidth: 600, marginBottom: 12 }}>
          <b>{c.title}</b> <Pill text={c.status} />
          <p>{c.body}</p>
          {c.admin_reply && <p><b>Admin:</b> {c.admin_reply}</p>}
        </div>
      ))}
    </Page>
  )
}
