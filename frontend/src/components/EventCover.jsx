// EduSync - Event cover picture.
// Draws a picture by event type. No image files needed.
// Use: <EventCover title="Campus Hackathon" />
// Later: <EventCover title="..." src={event.cover_url} /> when teacher uploads her own.

const INK = '#1B1B2F'
const CREAM = '#FFF6E5'
const VIOLET = '#7C5CFF'
const LIME = '#B8F23A'
const SUN = '#FFC93C'
const CORAL = '#FF6B5E'
const AQUA = '#3DD6D0'

// Pick type from the title words.
export function coverType(title = '') {
  const t = title.toLowerCase()
  if (/hack|code|coding|dev|tech/.test(t)) return 'hackathon'
  if (/guest|lecture|talk|speaker/.test(t)) return 'guest'
  if (/sport|cricket|football|kabaddi|match|tournament|run|marathon/.test(t)) return 'sports'
  if (/workshop|training|lab|bootcamp/.test(t)) return 'workshop'
  if (/seminar|conference|webinar|session/.test(t)) return 'seminar'
  if (/cultur|fest|dance|music|sing|drama|art|annual/.test(t)) return 'cultural'
  return 'default'
}

const BG = {
  hackathon: VIOLET, guest: SUN, sports: LIME,
  workshop: CORAL, seminar: AQUA, cultural: CORAL, default: VIOLET,
}

function Art({ type }) {
  const stroke = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' }

  if (type === 'hackathon') return (
    <g>
      <rect x="120" y="36" width="160" height="86" rx="10" fill={CREAM} {...stroke} />
      <rect x="132" y="48" width="136" height="62" rx="4" fill={INK} />
      <path d="M170 68 L152 79 L170 90" fill="none" stroke={LIME} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M230 68 L248 79 L230 90" fill="none" stroke={LIME} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M205 64 L195 94" stroke={SUN} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 126 H300 L288 138 H112 Z" fill={SUN} {...stroke} />
      <circle cx="60" cy="50" r="9" fill={LIME} {...stroke} />
      <rect x="318" y="34" width="22" height="22" rx="4" fill={CORAL} {...stroke} transform="rotate(14 329 45)" />
      <path d="M345 100 l6 12 l12 6 l-12 6 l-6 12 l-6 -12 l-12 -6 l12 -6 z" fill={SUN} {...stroke} />
    </g>
  )

  if (type === 'guest') return (
    <g>
      <rect x="176" y="22" width="48" height="74" rx="24" fill={CREAM} {...stroke} />
      <path d="M176 52 H224 M176 66 H224" stroke={INK} strokeWidth="4" />
      <path d="M158 82 Q158 116 200 116 Q242 116 242 82" fill="none" {...stroke} />
      <path d="M200 116 V136 M170 140 H230" fill="none" {...stroke} />
      <path d="M92 40 l7 14 l15 7 l-15 7 l-7 14 l-7 -14 l-15 -7 l15 -7 z" fill={VIOLET} {...stroke} />
      <path d="M312 84 l6 12 l12 6 l-12 6 l-6 12 l-6 -12 l-12 -6 l12 -6 z" fill={CORAL} {...stroke} />
      <circle cx="318" cy="40" r="9" fill={CREAM} {...stroke} />
      <circle cx="84" cy="116" r="8" fill={AQUA} {...stroke} />
    </g>
  )

  if (type === 'sports') return (
    <g>
      <circle cx="200" cy="78" r="50" fill={CREAM} {...stroke} />
      <path d="M200 28 V128 M150 78 H250" stroke={INK} strokeWidth="4" fill="none" />
      <path d="M165 43 Q200 78 165 113 M235 43 Q200 78 235 113" stroke={INK} strokeWidth="4" fill="none" />
      <path d="M40 140 H120 M290 140 H370" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M60 30 H110 M300 30 H350" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity=".35" />
      <circle cx="82" cy="84" r="10" fill={SUN} {...stroke} />
      <rect x="318" y="76" width="24" height="24" rx="5" fill={VIOLET} {...stroke} transform="rotate(-12 330 88)" />
    </g>
  )

  if (type === 'workshop') return (
    <g>
      <circle cx="170" cy="82" r="38" fill={SUN} {...stroke} />
      <circle cx="170" cy="82" r="14" fill={CREAM} {...stroke} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
        <rect key={a} x="162" y="32" width="16" height="16" rx="3" fill={SUN} {...stroke} transform={`rotate(${a} 170 82)`} />
      ))}
      <circle cx="170" cy="82" r="38" fill={SUN} {...stroke} />
      <circle cx="170" cy="82" r="14" fill={CREAM} {...stroke} />
      <circle cx="262" cy="52" r="22" fill={CREAM} {...stroke} />
      <circle cx="262" cy="52" r="8" fill={AQUA} {...stroke} />
      <path d="M232 128 L300 96" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M232 128 L300 96" stroke={LIME} strokeWidth="4" strokeLinecap="round" />
    </g>
  )

  if (type === 'seminar') return (
    <g>
      <rect x="96" y="28" width="208" height="102" rx="10" fill={CREAM} {...stroke} />
      <rect x="116" y="88" width="26" height="30" fill={VIOLET} {...stroke} />
      <rect x="152" y="68" width="26" height="50" fill={LIME} {...stroke} />
      <rect x="188" y="52" width="26" height="66" fill={SUN} {...stroke} />
      <path d="M230 52 H284 M230 68 H270 M230 84 H284" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M200 130 V146 M168 148 H232" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="58" cy="60" r="10" fill={SUN} {...stroke} />
      <path d="M344 40 l6 12 l12 6 l-12 6 l-6 12 l-6 -12 l-12 -6 l12 -6 z" fill={VIOLET} {...stroke} />
    </g>
  )

  if (type === 'cultural') return (
    <g>
      <circle cx="140" cy="108" r="22" fill={CREAM} {...stroke} />
      <path d="M160 108 V40 L246 26 V94" fill="none" {...stroke} />
      <circle cx="224" cy="94" r="22" fill={SUN} {...stroke} />
      <path d="M160 40 L246 26" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M92 40 l7 14 l15 7 l-15 7 l-7 14 l-7 -14 l-15 -7 l15 -7 z" fill={LIME} {...stroke} />
      <path d="M312 84 l6 12 l12 6 l-12 6 l-6 12 l-6 -12 l-12 -6 l12 -6 z" fill={VIOLET} {...stroke} />
    </g>
  )

  // default
  return (
    <g>
      <path d="M200 20 l16 40 l42 6 l-30 30 l8 42 l-36 -20 l-36 20 l8 -42 l-30 -30 l42 -6 z" fill={SUN} {...stroke} />
      <circle cx="90" cy="60" r="10" fill={LIME} {...stroke} />
      <rect x="306" y="96" width="24" height="24" rx="5" fill={CORAL} {...stroke} transform="rotate(12 318 108)" />
    </g>
  )
}

export default function EventCover({ title = '', type, src, height = 140, style }) {
  const box = {
    width: '100%', height, overflow: 'hidden', display: 'block',
    borderBottom: `3px solid ${INK}`, background: BG.default, ...style,
  }

  // Teacher uploaded picture wins.
  if (src) {
    return <img src={src} alt={title} style={{ ...box, objectFit: 'cover' }} />
  }

  const k = type || coverType(title)
  return (
    <svg
      viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice"
      role="img" aria-label={title || 'Event picture'}
      style={{ ...box, background: BG[k] || BG.default }}
    >
      <defs>
        <pattern id={`dots-${k}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill={INK} opacity=".16" />
        </pattern>
      </defs>
      <rect width="400" height="160" fill={`url(#dots-${k})`} />
      <Art type={k} />
    </svg>
  )
}
