import { useState } from 'react'
import api from '../../services/api'
import { Page, Btn, Table, Td, Pill, Notice, useLoad, todayISO, inputStyle, errMsg } from '../../components/admin/ui'

const STATES = [['present', 'good'], ['absent', 'danger'], ['leave', 'soft']]

export default function TeacherAttendance() {
  const [day, setDay] = useState(todayISO())
  const [month, setMonth] = useState(todayISO().slice(0, 7))
  const daily = useLoad(() => api.get('/admin/teacher-attendance', { params: { day } }), [day])
  const monthly = useLoad(() => api.get('/admin/teacher-attendance/summary', { params: { month } }), [month])

  const mark = (teacher_id, status) =>
    api.put('/admin/teacher-attendance', { teacher_id, day, status })
      .then(() => { daily.reload(); monthly.reload() })
      .catch((e) => daily.setError(errMsg(e)))

  const items = daily.data?.items || []
  return (
    <Page title="Teacher Attendance" sub="Mark who came today. Month summary is below.">
      <Notice>{daily.error || monthly.error}</Notice>
      <input type="date" style={{ ...inputStyle, maxWidth: 200, marginBottom: 14 }} value={day}
        max={todayISO()} onChange={(e) => setDay(e.target.value)} />
      <Table heads={['Teacher', 'Status', 'Mark']} empty={items.length === 0 ? 'No active teachers yet.' : ''}>
        {items.map((t) => (
          <tr key={t.teacher_id}>
            <Td><b>{t.full_name}</b></Td>
            <Td>{t.status ? <Pill text={t.status} /> : <span style={{ color: '#9a96b5' }}>not marked</span>}</Td>
            <Td>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {STATES.map(([s, kind]) => (
                  <Btn key={s} small kind={t.status === s ? kind : 'plain'} onClick={() => mark(t.teacher_id, s)}>{s}</Btn>
                ))}
              </div>
            </Td>
          </tr>
        ))}
      </Table>

      <h2 style={{ fontFamily: 'Fredoka, sans-serif', margin: '28px 0 10px' }}>Month summary</h2>
      <input type="month" style={{ ...inputStyle, maxWidth: 200, marginBottom: 14 }} value={month}
        onChange={(e) => setMonth(e.target.value)} />
      <Table heads={['Teacher', 'Present', 'Absent', 'Leave', 'Attendance %']}>
        {(monthly.data?.items || []).map((t) => (
          <tr key={t.teacher_id}>
            <Td><b>{t.full_name}</b></Td>
            <Td>{t.present}</Td><Td>{t.absent}</Td><Td>{t.leave}</Td>
            <Td>{t.percent === null ? '-' : `${t.percent}%`}</Td>
          </tr>
        ))}
      </Table>
    </Page>
  )
}
