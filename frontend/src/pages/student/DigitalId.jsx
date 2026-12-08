import DashboardLayout from '../../layouts/DashboardLayout'

const name = localStorage.getItem('full_name') || 'Student'
const ID = 'EDU-2026-0142'

const bars = ID.split('').flatMap((ch, i) => {
  const c = ch.charCodeAt(0)
  return [1 + (c % 3), 1 + ((c + i) % 2)]
})

const Row = ({ k, v }) => (
  <div>
    <p style={{ margin: 0, fontSize: '0.68rem', letterSpacing: '0.08em', color: '#8898aa', fontWeight: 700 }}>{k}</p>
    <p style={{ margin: 0, fontWeight: 800, color: '#1a1a2e', fontSize: '0.95rem' }}>{v}</p>
  </div>
)

export default function DigitalId() {
  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: '420px', margin: '1rem auto' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1a2e', margin: 0 }}>Digital ID</h1>
        <p style={{ color: '#8898aa', margin: '0.25rem 0 1.25rem' }}>Show this at gate, library and exams.</p>

        <div style={{ borderRadius: '24px', overflow: 'hidden', background: 'white', boxShadow: '0 10px 30px rgba(176,196,222,0.45)' }}>
          <div style={{ padding: '1.2rem 1.5rem', background: 'linear-gradient(135deg, #ff8c69, #ffb347)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b style={{ fontSize: '1.3rem' }}>EduSync ✦</b>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, background: 'rgba(255,255,255,0.25)', padding: '0.25rem 0.7rem', borderRadius: '999px' }}>STUDENT</span>
          </div>
          <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'linear-gradient(135deg,#ff8c69,#9b8ec4)', color: 'white', fontSize: '2.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {name[0].toUpperCase()}
            </div>
            <h2 style={{ margin: 0, fontWeight: 800, color: '#1a1a2e' }}>{name}</h2>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#4cc9a0', background: 'rgba(76,201,160,0.12)', padding: '0.3rem 0.9rem', borderRadius: '999px' }}>✓ Active</span>
            <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
              <Row k="STUDENT ID" v={ID} />
              <Row k="DEPARTMENT" v="Computer Eng." />
              <Row k="YEAR" v="2nd Year" />
              <Row k="VALID TILL" v="June 2027" />
            </div>
            <div style={{ display: 'flex', alignItems: 'stretch', height: 54, gap: 2, marginTop: '0.5rem' }}>
              {bars.map((w, i) => (
                <div key={i} style={{ width: w * 2, background: i % 2 === 0 ? '#1a1a2e' : 'transparent' }} />
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.7rem', color: '#8898aa' }}>{ID}</p>
          </div>
        </div>
        <p style={{ color: '#8898aa', fontSize: '0.75rem', textAlign: 'center', marginTop: '1rem' }}>Demo card. Real version: photo, signed QR code, from database.</p>
      </div>
    </DashboardLayout>
  )
}