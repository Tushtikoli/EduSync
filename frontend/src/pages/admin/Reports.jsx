import { useState } from 'react'
import api from '../../services/api'
import { Page, Btn, Notice, useLoad, card, C, money, inputStyle, errMsg } from '../../components/admin/ui'

export default function Reports() {
  const [days, setDays] = useState(7)
  const { data: r, error, setError } = useLoad(() => api.get('/admin/reports/weekly', { params: { days } }), [days])

  const download = async () => {
    try {
      const res = await api.get('/admin/reports/weekly.csv', { params: { days }, responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `edusync_report_${days}d.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) { setError(errMsg(e)) }
  }

  const groups = r ? [
    ['People', C.lav, [['New students', r.new_students], ['New teachers', r.new_teachers]]],
    ['Fees', C.yellow, [['Billed in period', money(r.fees_billed)], ['Collected in period', money(r.fees_collected)],
      ['Outstanding (all time)', money(r.fees_outstanding_total)]]],
    ['Teacher attendance', C.teal, [['Present', r.teacher_present], ['Absent', r.teacher_absent], ['Leave', r.teacher_leave]]],
    ['Complaints', C.pink, [['Opened', r.complaints_opened], ['Resolved', r.complaints_resolved]]],
    ['Office work', C.lime, [['Tasks created', r.tasks_created], ['Tasks done', r.tasks_done]]],
  ] : []

  return (
    <Page title="Reports" sub={r ? `${r.from} to ${r.to}` : ''}
      action={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select style={{ ...inputStyle, width: 150 }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <Btn kind="soft" onClick={download}>Download CSV</Btn>
          <Btn kind="dark" onClick={() => window.print()}>Print / PDF</Btn>
        </div>
      }>
      <Notice>{error}</Notice>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {groups.map(([title, color, rows]) => (
          <div key={title} style={card}>
            <div style={{ background: color, border: `2.5px solid ${C.ink}`, borderRadius: 10, padding: '4px 10px',
              fontWeight: 800, marginBottom: 10, display: 'inline-block', color: C.ink }}>{title}</div>
            {rows.map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0',
                borderBottom: '1.5px dashed #e7e3f7', color: C.ink }}>
                <span>{k}</span><b>{v}</b>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Page>
  )
}
