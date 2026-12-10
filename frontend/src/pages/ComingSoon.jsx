import DashboardLayout from '../../layouts/DashboardLayout'

const INK = '#1B1340'

export default function ComingSoon({ role = 'student', title = 'Coming Soon', emoji }) {
  return (
    <DashboardLayout role={role}>
      <div className="card-still pop" data-buddy="This page is still cooking. Check back soon!"
        style={{ maxWidth: 520, margin: '60px auto', background: '#FFE08A', borderRadius: 36, padding: '44px 32px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <span className="float-b" style={{ position: 'absolute', right: -20, top: -20, width: 90, height: 90, borderRadius: '50%', background: '#FF9E9E', border: '2.5px solid ' + INK }} />
        <span className="spin-slow" style={{ position: 'absolute', left: 24, bottom: 24, width: 36, height: 36, borderRadius: 10, background: '#C6F432', border: '2.5px solid ' + INK }} />
        <div className="float-a" style={{ position: 'relative', width: 90, height: 90, borderRadius: 28, background: '#6C4DFF', color: '#FFF9EE', border: '2.5px solid ' + INK, boxShadow: '4px 4px 0 ' + INK, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: '1.7rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif' }}>
          {emoji || 'SOON'}
        </div>
        <h1 style={{ margin: 0, fontSize: '2.2rem', position: 'relative' }}>{title}</h1>
        <p style={{ margin: '8px 0 22px', fontWeight: 500, position: 'relative' }}>This page is being built. Check back soon.</p>
        <div style={{ height: 16, borderRadius: 999, border: '2.5px solid ' + INK, background: 'white', overflow: 'hidden', position: 'relative' }}>
          <div className="stripes" style={{ width: '60%', height: '100%', backgroundColor: '#6C4DFF' }} />
        </div>
      </div>
    </DashboardLayout>
  )
}