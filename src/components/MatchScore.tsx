'use client'

import { useId } from 'react'
import CountUp from '@/components/CountUp'

const tier = (score: number) => (score >= 95 ? 'Perfecte match' : score >= 85 ? 'Topmatch' : score >= 70 ? 'Sterke match' : score >= 50 ? 'Goede match' : 'Mogelijke match')

/** The match score as the showpiece: glowing gradient ring on black, counting up. `size` in px. */
export default function MatchScore({ score, size = 160, className = '' }: { score: number; size?: number; className?: string }) {
  const gradient = useId()
  const top = score >= 85

  return (
    <div className={`flex flex-col items-center ${className}`} role="img" aria-label={`${score}% match, ${tier(score)}`}>
      <div className="burst relative" style={{ width: size, height: size }} aria-hidden>
        <span className="halo absolute inset-0 rounded-full bg-[conic-gradient(#ff5a43,#ffb199,#a48cf0,#ff5a43)]" />
        <span className="absolute inset-0 rounded-full bg-[#16110d] shadow-2xl" />
        <span className="orbit dial absolute inset-[3%]" />
        {top && <span className="orbit absolute inset-0"><span className="absolute left-1/2 -top-1 w-2.5 h-2.5 -ml-1 rounded-full bg-white shadow-[0_0_12px_3px_#ffb199]" /></span>}
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90 overflow-visible">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffb199" />
              <stop offset="0.5" stopColor="#ff5a43" />
              <stop offset="1" stopColor="#a48cf0" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="39" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="8" />
          <circle cx="50" cy="50" r="39" fill="none" stroke={`url(#${gradient})`} strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} className="sweep drop-shadow-[0_0_5px_#ff5a43]" />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <span className="font-semibold leading-none tracking-tight" style={{ fontSize: size * 0.25 }}><CountUp value={`${score}%`} ms={1600} /></span>
          <span className="uppercase tracking-[0.2em] text-white/60" style={{ fontSize: Math.max(8, size * 0.065) }}>match</span>
        </span>
      </div>
      <span className="rise -mt-2 relative whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-900 shadow-lg" style={{ '--step': 6 } as React.CSSProperties} aria-hidden>
        {top ? '✦ ' : ''}{tier(score)}
      </span>
    </div>
  )
}
