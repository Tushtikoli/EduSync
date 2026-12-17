import { SettingsBulb } from '../campus/CampusExtras'
import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import AdminPlus from '../components/admin/AdminPlus'
import '../styles/design-system.css'

const CSS = `
.es-topbar{display:none}
.es-overlay{display:none}
.es-sidebar{transition:transform .25s ease}
@media (max-width: 820px){
  .es-topbar{display:flex;position:fixed;top:0;left:0;right:0;height:56px;align-items:center;gap:12px;
    padding:0 14px;background:#fff;border-bottom:2.5px solid #1B1340;z-index:40}
  .es-burger{width:40px;height:40px;border-radius:12px;border:2.5px solid #1B1340;background:#FFC83D;
    font-size:20px;font-weight:800;cursor:pointer;line-height:1}
  .es-sidebar{transform:translateX(-100%);width:min(280px,82vw) !important}
  .es-sidebar.open{transform:translateX(0);box-shadow:6px 0 0 rgba(27,19,64,.25)}
  .es-overlay.show{display:block;position:fixed;inset:0;background:rgba(27,19,64,.45);z-index:45}
  .es-main{margin-left:0 !important;padding:72px 1rem 1.5rem !important}
}
`

export default function DashboardLayout({ children, role }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <style>{CSS}</style>
      <div className="es-topbar">
        <button className="es-burger" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
        <b style={{ fontFamily: 'Fredoka, sans-serif', fontSize: '1.2rem', color: '#1B1340' }}>EduSync</b>
      </div>
      <div className={'es-overlay' + (open ? ' show' : '')} onClick={close} />
      <Sidebar role={role} open={open} onClose={close} />
      <SettingsBulb user={{ name: localStorage.getItem('full_name') || role, department: localStorage.getItem('department'), role }} />
      <main
        className="es-main"
        style={{
          marginLeft: '240px',
          flex: 1,
          padding: '2rem',
          minHeight: '100vh',
          background: 'var(--color-bg)',
          minWidth: 0,
        }}
      >
        {children}
      </main>
      {role === 'admin' && <AdminPlus />}
    </div>
  )
}
