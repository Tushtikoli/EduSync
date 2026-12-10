const base = {
  width: 28, height: 28, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
}

export const Icon = {
  lecture: (p) => (
    <svg {...base} {...p}>
      <circle cx="9" cy="6.5" r="2.6" />
      <path d="M4 21v-4a5 5 0 0 1 10 0v4" />
      <path d="M17 8a4.5 4.5 0 0 1 0 5.5" />
      <path d="M19.8 5.5a8.5 8.5 0 0 1 0 10.5" />
    </svg>
  ),
  laptop: (p) => (
    <svg {...base} {...p}>
      <rect x="3.5" y="5" width="17" height="11" rx="2" />
      <path d="M2 19.5h20" />
    </svg>
  ),
  trophy: (p) => (
    <svg {...base} {...p}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" />
      <path d="M12 13v4M9 21h6M10 17h4" />
    </svg>
  ),
  exam: (p) => (
    <svg {...base} {...p}>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  ),
  video: (p) => (
    <svg {...base} {...p}>
      <rect x="2.5" y="6" width="12.5" height="12" rx="2.5" />
      <path d="M15 10.5l6.5-3.5v10L15 13.5" />
    </svg>
  ),
  calendar: (p) => (
    <svg {...base} {...p}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  ),
  clock: (p) => (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  book: (p) => (
    <svg {...base} {...p}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M4 5.5v16" />
    </svg>
  ),
}