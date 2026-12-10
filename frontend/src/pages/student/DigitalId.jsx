import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import DashboardLayout from '../../layouts/DashboardLayout'

const INK = '#1B1340'
const NAME = localStorage.getItem('full_name') || 'Student'
const ID = localStorage.getItem('student_id') || 'EDU-2026-0142'
const PHOTO_KEY = 'edusync_id_photo'

const INFO = [
  ['STUDENT ID', ID],
  ['DEPARTMENT', 'BSc IT'],
  ['SEMESTER', '5'],
  ['VALID TILL', 'June 2027'],
]

const ACCESS = [
  ['GT', 'Main Gate', 'Allowed', '#FFC83D'],
  ['LB', 'Library', 'Allowed', '#27D3C3'],
  ['EX', 'Exam Hall', 'Allowed', '#FF9E9E'],
  ['CN', 'Canteen', 'Allowed', '#C6F432'],
]

const face = {
  position: 'absolute', inset: 0, borderRadius: 30, overflow: 'hidden',
  background: 'white', border: '2.5px solid ' + INK, boxShadow: '6px 6px 0 ' + INK,
  backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
}

const btn = {
  padding: '0.65rem 1.4rem', borderRadius: 999, border: '2.5px solid ' + INK,
  cursor: 'pointer', fontWeight: 700, background: 'white', color: INK,
  boxShadow: '3px 3px 0 ' + INK, textDecoration: 'none', display: 'inline-block', fontSize: '0.9rem',
}

const loadPhoto = () => {
  try { return localStorage.getItem(PHOTO_KEY) } catch { return null }
}

const shrink = (file, done) => {
  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const size = 240
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const side = Math.min(img.width, img.height)
      const sx = (img.width - side) / 2
      const sy = (img.height - side) / 2
      canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, size, size)
      done(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.src = reader.result
  }
  reader.readAsDataURL(file)
}

export default function DigitalId() {
  const [flipped, setFlipped] = useState(false)
  const [photo, setPhoto] = useState(loadPhoto)
  const fileRef = useRef(null)

  const onPhoto = (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    shrink(f, (data) => {
      setPhoto(data)
      try { localStorage.setItem(PHOTO_KEY, data) } catch { /* ignore */ }
    })
  }

  const removePhoto = () => {
    setPhoto(null)
    try { localStorage.removeItem(PHOTO_KEY) } catch { /* ignore */ }
  }

  const qrValue = 'EDUSYNC|' + ID + '|' + NAME

  return (
    <DashboardLayout role="student">
      <div style={{ maxWidth: 430, margin: '0.5rem auto' }}>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Digital ID</h1>
        <p style={{ color: 'rgba(27,19,64,0.7)', margin: '0.25rem 0 1.25rem', fontWeight: 500 }}>
          Show at gate, library and exams. Tap card to flip.
        </p>

        <div
          className="pop"
          data-buddy="Tap the card to flip it. Back side shows where you can enter. QR is for guards."
          onClick={() => setFlipped((f) => !f)}
          style={{ perspective: '1200px', height: 590, cursor: 'pointer' }}
        >
          <div style={{
            position: 'relative', width: '100%', height: '100%',
            transformStyle: 'preserve-3d', transition: 'transform 0.7s cubic-bezier(0.4, 1.3, 0.5, 1)',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}>

            {/* FRONT */}
            <div style={face}>
              <div className="stripes" style={{ padding: '1.1rem 1.5rem', backgroundColor: '#6C4DFF', color: '#FFF9EE', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2.5px solid ' + INK }}>
                <b style={{ fontSize: '1.4rem', fontFamily: 'Fredoka, sans-serif' }}>EduSync</b>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, background: '#C6F432', color: INK, border: '2px solid ' + INK, padding: '0.25rem 0.8rem', borderRadius: 999 }}>STUDENT</span>
              </div>

              <div style={{ padding: '1.2rem 1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                <div className="float-a" style={{ width: 112, height: 112, borderRadius: '50%', padding: 5, background: '#C6F432', border: '2.5px solid ' + INK, boxSizing: 'border-box' }}>
                  {photo
                    ? <img src={photo} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '2.5px solid ' + INK, boxSizing: 'border-box' }} />
                    : <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#FFC83D', border: '2.5px solid ' + INK, boxSizing: 'border-box', color: INK, fontSize: '2.6rem', fontWeight: 700, fontFamily: 'Fredoka, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{NAME[0].toUpperCase()}</div>}
                </div>

                <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{NAME}</h2>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: INK, background: '#C6F432', border: '2px solid ' + INK, padding: '0.25rem 0.9rem', borderRadius: 999 }}>ACTIVE</span>

                <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  {INFO.map(([k, v]) => (
                    <div key={k} style={{ background: '#FFF9EE', border: '2px solid ' + INK, borderRadius: 14, padding: '6px 10px' }}>
                      <p style={{ margin: 0, fontSize: '0.62rem', letterSpacing: '0.08em', color: 'rgba(27,19,64,0.65)', fontWeight: 700 }}>{k}</p>
                      <p style={{ margin: 0, fontWeight: 700, fontSize: '0.88rem' }}>{v}</p>
                    </div>
                  ))}
                </div>

                <div style={{ padding: 8, background: 'white', border: '2.5px solid ' + INK, borderRadius: 16 }}>
                  <QRCodeSVG value={qrValue} size={108} fgColor={INK} />
                </div>
              </div>
            </div>

            {/* BACK */}
            <div style={{ ...face, transform: 'rotateY(180deg)' }}>
              <div className="stripes" style={{ padding: '1.1rem 1.5rem', backgroundColor: '#FF6B6B', color: '#FFF9EE', fontWeight: 700, fontSize: '1.2rem', fontFamily: 'Fredoka, sans-serif', borderBottom: '2.5px solid ' + INK }}>
                Campus Access
              </div>
              <div style={{ padding: '1.2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {ACCESS.map(([tag, label, status, color]) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.6rem 0.9rem', borderRadius: 18, background: '#FFF9EE', border: '2px solid ' + INK }}>
                    <span style={{ width: 38, height: 38, borderRadius: 12, background: color, color: INK, border: '2px solid ' + INK, fontWeight: 800, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{tag}</span>
                    <span style={{ flex: 1, fontWeight: 700 }}>{label}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, background: '#C6F432', border: '2px solid ' + INK, borderRadius: 999, padding: '2px 10px' }}>{status}</span>
                  </div>
                ))}
                <div style={{ padding: '0.9rem 1rem', borderRadius: 18, background: '#FFE08A', border: '2px solid ' + INK }}>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: '0.8rem' }}>If found, please return to</p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', fontWeight: 500 }}>EduSync College Office, Admin Block</p>
                </div>
                <p style={{ margin: 0, textAlign: 'center', fontSize: '0.7rem', color: 'rgba(27,19,64,0.65)' }}>Not transferable. Valid with college rules.</p>
              </div>
            </div>

          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.7rem', justifyContent: 'center', marginTop: '1.4rem', flexWrap: 'wrap' }}>
          <button onClick={() => fileRef.current.click()} style={{ ...btn, background: '#111', color: 'white' }}>
            {photo ? 'Change photo' : 'Add photo'}
          </button>
          {photo && <button onClick={removePhoto} style={btn}>Remove</button>}
          <button onClick={() => setFlipped((f) => !f)} style={{ ...btn, background: '#FFC83D' }}>Flip</button>
          <Link to="/student/face-attendance" style={{ ...btn, background: '#C6F432' }}>Face attendance</Link>
          <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none' }} />
        </div>

        <p style={{ color: 'rgba(27,19,64,0.6)', fontSize: '0.75rem', textAlign: 'center', marginTop: '1rem' }}>
          Demo card. Real version: photo and QR signed by backend, so gate guard can verify.
        </p>
      </div>
    </DashboardLayout>
  )
}