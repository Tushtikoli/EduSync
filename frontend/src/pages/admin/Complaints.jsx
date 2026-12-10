import { useState } from 'react'
import api from '../../services/api'
import { Page, Btn, Pill, Notice, useLoad, card, C, inputStyle, errMsg } from '../../components/admin/ui'

function Item({ c, onSaved, onError }) {
  const [reply, setReply] = useState(c.admin_reply || '')
  const [status, setStatus] = useState(c.status)
  const save = () =>
    api.patch(`/admin/complaints/${c.id}`, { status, admin_reply: reply || null })
      .then(onSaved).catch((e) => onError(errMsg(e)))
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <b style={{ color: C.ink }}>{c.title}</b>
        <Pill text={c.status} />
      </div>
      <p style={{ margin: '4px 0', fontSize: '0.8rem', color: '#5b5680' }}>
        From {c.from_name} ({c.from_role}) - {c.created_at ? c.created_at.slice(0, 10) : ''}
      </p>
      <p style={{ margin: '8px 0' }}>{c.body}</p>
      <textarea rows={2} style={{ ...inputStyle, marginBottom: 8 }} placeholder="Write a reply" value={reply}
        onChange={(e) => setReply(e.target.value)} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <select style={{ ...inputStyle, width: 150 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">open</option>
          <option value="in_progress">in progress</option>
          <option value="resolved">resolved</option>
        </select>
        <Btn small onClick={save}>Save</Btn>
      </div>
    </div>
  )
}

export default function Complaints() {
  const [status, setStatus] = useState('')
  const [saved, setSaved] = useState('')
  const { data, error, reload, setError } = useLoad(
    () => api.get('/admin/complaints', { params: { status: status || undefined } }), [status])

  const onSaved = () => {
    setError('')
    setSaved('Saved.')
    reload()
    setTimeout(() => setSaved(''), 2500)
  }

  return (
    <Page title="Complaints" sub="Complaints from students and teachers">
      <Notice>{error}</Notice>
      <Notice kind="ok">{saved}</Notice>
      <select style={{ ...inputStyle, maxWidth: 220, marginBottom: 14 }} value={status}
        onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option>
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="resolved">Resolved</option>
      </select>
      {data && data.length === 0 && <p>No complaints here.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        {(data || []).map((c) => (
          <Item key={c.id + c.status + (c.admin_reply || '')} c={c} onSaved={onSaved} onError={setError} />
        ))}
      </div>
    </Page>
  )
}