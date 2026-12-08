import DashboardLayout from '../../layouts/DashboardLayout'

export default function ComingSoon({ role = 'student', title = 'Coming Soon', emoji = '🚧', note = 'Caveman still build this.' }) {
  return (
    <DashboardLayout role={role}>
      <div style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div style={{ fontSize: '4rem' }}>{emoji}</div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e', margin: '1rem 0 0.5rem' }}>{title}</h1>
        <p style={{ color: '#8898aa' }}>{note}</p>
      </div>
    </DashboardLayout>
  )
}