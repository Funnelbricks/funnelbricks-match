import { useId } from 'react'

/** "workstr" drawn in round strokes: the check-W from the logo is the first letter, its last stroke reaching higher. */
export default function Wordmark({ className = '', draw = false, white = false }: { className?: string; draw?: boolean; white?: boolean }) {
  const gradient = useId()
  return (
    <svg viewBox="0 0 196 52" className={className} fill="none" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Workstr">
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="4" y1="44" x2="48" y2="6">
          <stop offset="0" stopColor="#ff5a43" />
          <stop offset="0.55" stopColor="#ff7d6b" />
          <stop offset="1" stopColor="#a48cf0" />
        </linearGradient>
      </defs>
      <path className={draw ? 'draw' : undefined} pathLength="1" d="M5 23 14 44 23 29 32 44 48 5" stroke={white ? '#fff' : `url(#${gradient})`} strokeWidth="8" />
      <g stroke="currentColor">
        <circle cx="65" cy="32.5" r="11.5" />
        <path d="M86 44V21M86 30c1-6 5-9.500 12-9" />
        <path d="M107 8v36M122 21l-14 13M113 30l10 14" />
        <path d="M146 23.500c-2-2-5-3-8-2.500-4 .5-6.500 2.500-6.500 5.500 0 8 16 3.500 16 11.500 0 3.500-3.500 6-8 6-3.500 0-6.500-1-8.500-3" />
        <path d="M159 11v25c0 6 4 9 10 7.500M154 21h14" />
        <path d="M180 44V21M180 30c1-6 5-9.500 12-9" />
      </g>
    </svg>
  )
}
