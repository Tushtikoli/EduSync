import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authAPI } from '../../services/api'

const INK = '#1B1340'

const label = { display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 6, color: INK }

const field = {
  width: '100%', boxSizing: 'border-box', padding: '13px 16px', borderRadius: 16,
  border: '2.5px solid ' + INK, background: '#FFF9EE', color: INK,
  fontFamily: 'inherit', fontSize: '0.95rem', outline: 'none',
}

const TAGS = [
  ['Attendance', '#C6F432', -4],
  ['Digital ID', '#FFC83D', 3],
  ['Live Classes', '#27D3C3', -2],
  ['AI Tutor', '#FF9E9E', 4],
]

export default function Login() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await authAPI.login(formData)
      const { access_token, role, full_name } = response.data
      localStorage.setItem('token', access_token)
      localStorage.setItem('role', role)
      localStorage.setItem('full_name', full_name)
      if (role === 'student') navigate('/student/dashboard')
      else if (role === 'teacher') navigate('/teacher/dashboard')
      else if (role === 'admin') navigate('/admin/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 32, flexWrap: 'wrap', padding: 24, boxSizing: 'border-box' }}>

      {/* LEFT: hero */}
      <div className="card-still pop" data-buddy="Me Sync, your campus buddy. Log in and me show you around."
        style={{ width: 430, maxWidth: '100%', minHeight: 440, boxSizing: 'border-box', background: '#6C4DFF', borderRadius: 36, padding: 36, color: '#FFF9EE', position: 'relative', overflow: 'hidden' }}>
        <span className="float-b" style={{ position: 'absolute', right: -26, top: -26, width: 120, height: 120, borderRadius: '50%', background: '#FFC83D', border: '2.5px solid ' + INK }} />
        <span className="spin-slow" style={{ position: 'absolute', right: 40, bottom: 40, width: 64, height: 64, borderRadius: 18, background: '#C6F432', border: '2.5px solid ' + INK }} />
        <span className="float-a" style={{ position: 'absolute', left: 150, bottom: 22, width: 30, height: 30, borderRadius: '50%', background: '#FF6B6B', border: '2.5px solid ' + INK }} />

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 46, height: 46, borderRadius: 15, background: '#FFF9EE', color: INK, border: '2.5px solid ' + INK, boxShadow: '3px 3px 0 ' + INK, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>ES</div>
          <b style={{ fontFamily: 'Fredoka, sans-serif', fontSize: '1.6rem' }}>EduSync</b>
        </div>

        <h1 style={{ position: 'relative', color: '#FFF9EE', fontSize: '3rem', lineHeight: 1.05, margin: '36px 0 12px' }}>
          Learn.<br />Sync.<br />Grow.
        </h1>
        <p style={{ position: 'relative', margin: '0 0 24px', fontWeight: 500, opacity: 0.92 }}>Your smart campus in one place.</p>

        <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 10, maxWidth: 300 }}>
          {TAGS.map(([t, c, r]) => (
            <span key={t} style={{ background: c, color: INK, border: '2px solid ' + INK, borderRadius: 999, padding: '5px 14px', fontWeight: 800, fontSize: '0.75rem', transform: 'rotate(' + r + 'deg)', boxShadow: '2px 2px 0 ' + INK }}>
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* RIGHT: form */}
      <div className="card-still pop" style={{ animationDelay: '120ms', width: 430, maxWidth: '100%', boxSizing: 'border-box', background: 'white', borderRadius: 36, padding: 36 }}>
        <h2 style={{ margin: 0, fontSize: '2rem' }}>Welcome back</h2>
        <p style={{ margin: '4px 0 22px', fontWeight: 500, color: 'rgba(27,19,64,0.65)' }}>Sign in to your campus.</p>

        {error && (
          <div style={{ background: '#FFC2BC', border: '2.5px solid ' + INK, borderRadius: 16, padding: '10px 14px', marginBottom: 16, fontWeight: 600, fontSize: '0.85rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }} data-buddy="Use the email you registered with.">
            <label style={label}>Email</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              style={field}
              placeholder="you@example.com"
            />
          </div>
          <div style={{ marginBottom: 22 }} data-buddy="Forgot password? Ask your college office to reset it.">
            <label style={label}>Password</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              style={field}
              placeholder="........"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{ width: '100%', padding: 14, borderRadius: 999, border: '2.5px solid ' + INK, boxShadow: '4px 4px 0 ' + INK, background: '#111', color: 'white', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', fontFamily: 'inherit', opacity: loading ? 0.6 : 1 }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', margin: '22px 0 0', fontWeight: 500, fontSize: '0.9rem' }}>
          No account?{' '}
          <Link to="/register" style={{ color: '#6C4DFF', fontWeight: 800 }}>Register here</Link>
        </p>
      </div>
    </div>
  )
}