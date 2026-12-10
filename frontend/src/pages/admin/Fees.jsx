import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../../services/api'
import { Page, Btn, Modal, Field, Table, Td, Pill, Notice, useLoad, money, inputStyle, errMsg } from '../../components/admin/ui'

export default function Fees() {
  const loc = useLocation()
  const [status, setStatus] = useState('')
  const { data, error, reload, setError } = useLoad(
    () => api.get('/admin/fees', { params: { status: status || undefined } }), [status])
  const [students, setStudents] = useState([])
  const [add, setAdd] = useState(false)
  const [pay, setPay] = useState(null)
  const [form, setForm] = useState({ student_id: '', title: '', amount: '', due_date: '' })
  const [payAmt, setPayAmt] = useState('')

  const openAdd = () => {
    setAdd(true)
    api.get('/admin/users', { params: { role: 'student', limit: 200 } })
      .then((r) => setStudents(r.data.items)).catch((e) => setError(errMsg(e)))
  }
  useEffect(() => { if (new URLSearchParams(loc.search).get('add') === '1') openAdd() }, [loc.search, loc.key])

  const saveFee = (e) => {
    e.preventDefault()
    api.post('/admin/fees', { ...form, amount: Number(form.amount), due_date: form.due_date || null })
      .then(() => { setAdd(false); setForm({ student_id: '', title: '', amount: '', due_date: '' }); reload() })
      .catch((err) => setError(errMsg(err)))
  }
  const savePay = (e) => {
    e.preventDefault()
    api.post(`/admin/fees/${pay.id}/pay`, { amount: Number(payAmt) })
      .then(() => { setPay(null); reload() }).catch((err) => setError(errMsg(err)))
  }

  const rows = data || []
  const sum = (k) => rows.reduce((a, f) => a + f[k], 0)

  return (
    <Page title="Fees" sub={`Billed ${money(sum('amount'))} - Collected ${money(sum('paid_amount'))} - Pending ${money(sum('balance'))}`}
      action={<Btn onClick={openAdd}>+ Add Fee</Btn>}>
      <Notice>{error}</Notice>
      <select style={{ ...inputStyle, maxWidth: 220, marginBottom: 14 }} value={status}
        onChange={(e) => setStatus(e.target.value)}>
        <option value="">All fees</option>
        <option value="due">Due</option>
        <option value="partial">Partial</option>
        <option value="overdue">Overdue</option>
        <option value="paid">Paid</option>
      </select>
      <Table heads={['Student', 'Fee', 'Amount', 'Paid', 'Balance', 'Due date', 'Status', 'Actions']}
        empty={rows.length === 0 ? 'No fees found.' : ''}>
        {rows.map((f) => (
          <tr key={f.id}>
            <Td><b>{f.student_name}</b></Td>
            <Td>{f.title}</Td>
            <Td>{money(f.amount)}</Td>
            <Td>{money(f.paid_amount)}</Td>
            <Td>{money(f.balance)}</Td>
            <Td>{f.due_date || '-'}</Td>
            <Td><Pill text={f.status} /></Td>
            <Td>
              <div style={{ display: 'flex', gap: 6 }}>
                {f.status !== 'paid' && <Btn small kind="good" onClick={() => { setPay(f); setPayAmt(String(f.balance)) }}>Take payment</Btn>}
                <Btn small kind="danger" onClick={() => {
                  if (window.confirm('Delete this fee and its payments?'))
                    api.delete(`/admin/fees/${f.id}`).then(reload).catch((e) => setError(errMsg(e)))
                }}>Delete</Btn>
              </div>
            </Td>
          </tr>
        ))}
      </Table>

      {add && (
        <Modal title="Add Fee" onClose={() => setAdd(false)}>
          <form onSubmit={saveFee}>
            <Field label="Student">
              <select required style={inputStyle} value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                <option value="">Choose student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.email})</option>)}
              </select>
            </Field>
            <Field label="Fee name (example: Semester 5 tuition)"><input required minLength={2} style={inputStyle}
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Amount (Rs)"><input required type="number" min="1" step="0.01" style={inputStyle}
              value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Due date"><input type="date" style={inputStyle} value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field>
            <Btn type="submit">Save</Btn>
          </form>
        </Modal>
      )}
      {pay && (
        <Modal title={`Payment - ${pay.student_name}`} onClose={() => setPay(null)}>
          <p>{pay.title}. Balance: <b>{money(pay.balance)}</b></p>
          <form onSubmit={savePay}>
            <Field label="Amount received (Rs)"><input required type="number" min="1" step="0.01"
              max={pay.balance} style={inputStyle} value={payAmt} onChange={(e) => setPayAmt(e.target.value)} /></Field>
            <Btn type="submit" kind="good">Record payment</Btn>
          </form>
        </Modal>
      )}
    </Page>
  )
}
