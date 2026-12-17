import { useEffect, useRef, useState } from 'react'

const IDLE_TIPS = [
  'Tip: mark face attendance before class start.',
  'Tip: tap the Digital ID card to flip it.',
  'Tip: hover any card. Me tell you more.',
  'Tip: 75% attendance keeps exam doors open.',
  'Tip: join online class 5 minutes early.',
]

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function Buddy() {
  const boxRef = useRef(null)
  const tiltRef = useRef(null)
  const eyesRef = useRef(null)
  const pos = useRef({ x: window.innerWidth - 120, y: window.innerHeight - 140 })
  const target = useRef({ x: window.innerWidth - 120, y: window.innerHeight - 140 })
  const lastMove = useRef(Date.now())
  const hovering = useRef(false)
  const tipIdx = useRef(0)

  const [say, setSay] = useState('')
  const [flip, setFlip] = useState(false)
  const [jump, setJump] = useState(false)

  useEffect(() => {
    let raf
    let hideTimer

    if (!sessionStorage.getItem('sync_intro')) {
      sessionStorage.setItem('sync_intro', '1')
      setSay('Me Sync! Move mouse. Me follow you.')
      hideTimer = setTimeout(() => { if (!hovering.current) setSay('') }, 4500)
    }

    const onMove = (e) => {
      target.current = { x: e.clientX + 34, y: e.clientY + 30 }
      lastMove.current = Date.now()
    }
    const onOver = (e) => {
      const el = e.target.closest ? e.target.closest('[data-buddy]') : null
      hovering.current = !!el
      setSay(el ? el.getAttribute('data-buddy') : '')
    }
    const onDown = () => {
      setJump(true)
      setTimeout(() => setJump(false), 450)
    }

    const tick = () => {
      const p = pos.current
      const t = target.current
      const dx = t.x - p.x
      const dy = t.y - p.y
      p.x += dx * 0.12
      p.y += dy * 0.12
      const x = clamp(p.x, 8, window.innerWidth - 80)
      const y = clamp(p.y, 8, window.innerHeight - 90)
      if (boxRef.current) boxRef.current.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      if (tiltRef.current) tiltRef.current.style.transform = 'rotate(' + clamp(dx / 14, -14, 14) + 'deg)'
      if (eyesRef.current) eyesRef.current.style.transform = 'translate(' + clamp(dx / 10, -3, 3) + 'px,' + clamp(dy / 10, -2, 2) + 'px)'
      setFlip(x > window.innerWidth - 320)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const idle = setInterval(() => {
      if (hovering.current) return
      if (Date.now() - lastMove.current < 8000) return
      setSay(IDLE_TIPS[tipIdx.current++ % IDLE_TIPS.length])
      setTimeout(() => { if (!hovering.current) setSay('') }, 5000)
    }, 4000)

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseover', onOver)
    window.addEventListener('mousedown', onDown)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(idle)
      clearTimeout(hideTimer)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
      window.removeEventListener('mousedown', onDown)
    }
  }, [])

  const INK = '#1B1340'

  return (
    <div className="sync-buddy" ref={boxRef} style={{ position: 'fixed', top: 0, left: 0, zIndex: 9999, pointerEvents: 'none', willChange: 'transform' }}>
      <div className={jump ? 'sync-jump' : 'sync-float'} style={{ position: 'relative' }}>
        <div ref={tiltRef} style={{ transformOrigin: '50% 90%' }}>
          <svg width="64" height="74" viewBox="0 0 64 74">
            <line x1="32" y1="5" x2="32" y2="15" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <circle cx="32" cy="5" r="5" fill="#C6F432" stroke={INK} strokeWidth="3" />
            <rect x="1" y="29" width="8" height="14" rx="4" fill="#FFC83D" stroke={INK} strokeWidth="2.5" />
            <rect x="55" y="29" width="8" height="14" rx="4" fill="#FFC83D" stroke={INK} strokeWidth="2.5" />
            <rect x="6" y="14" width="52" height="42" rx="18" fill="#6C4DFF" stroke={INK} strokeWidth="3" />
            <rect x="13" y="22" width="38" height="26" rx="12" fill="#FFF9EE" stroke={INK} strokeWidth="2.5" />
            <g ref={eyesRef}>
              <g className="sync-blink">
                <circle cx="24" cy="34" r="4.5" fill={INK} />
                <circle cx="40" cy="34" r="4.5" fill={INK} />
                <circle cx="22.5" cy="32.5" r="1.4" fill="#fff" />
                <circle cx="38.5" cy="32.5" r="1.4" fill="#fff" />
              </g>
            </g>
            <path d="M27 42 Q32 47 37 42" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <circle cx="17" cy="43" r="2.5" fill="#FF6B6B" opacity="0.75" />
            <circle cx="47" cy="43" r="2.5" fill="#FF6B6B" opacity="0.75" />
            <rect x="19" y="58" width="10" height="11" rx="4.5" fill="#FFC83D" stroke={INK} strokeWidth="2.5" />
            <rect x="35" y="58" width="10" height="11" rx="4.5" fill="#FFC83D" stroke={INK} strokeWidth="2.5" />
          </svg>
        </div>

        {say && (
          <div className="pop" style={{
            position: 'absolute', top: 6, width: 230,
            left: flip ? 'auto' : 72, right: flip ? 72 : 'auto',
            background: 'white', color: INK, border: '2.5px solid ' + INK, borderRadius: 18,
            padding: '10px 14px', fontSize: '0.82rem', fontWeight: 600, lineHeight: 1.35,
            boxShadow: '4px 4px 0 ' + INK,
          }}>
            {say}
          </div>
        )}
      </div>
    </div>
  )
}