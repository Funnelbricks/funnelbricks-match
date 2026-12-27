'use client'

import { useId } from 'react'
import CountUp from '@/components/CountUp'

const tier = (score: number) => (score >= 95 ? 'Perfecte match' : score >= 85 ? 'Topmatch' : score >= 70 ? 'Sterke match' : score >= 50 ? 'Redelijke match' : 'Past minder')

/** The match score: a quiet white dial with one gradient arc. `size` in px; big ones also name the tier. */
export default function MatchScore({ score, size = 160, className = '' }: { score: number; size?: number; className?: string }) {
  const gradient = useId()

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`} role="img" aria-label={`${score}% match, ${tier(score)}`}>
      <div className="burst relative rounded-full bg-white shadow-[0_10px_30px_-10px_rgb(20_18_12/0.45)]" style={{ width: size, height: size }} aria-hidden>
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff5a43" />
              <stop offset="1" stopColor="#a48cf0" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="43" fill="none" stroke="#f0eee9" strokeWidth="6" />
          <circle cx="50" cy="50" r="43" fill="none" stroke={`url(#${gradient})`} strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} className="sweep" />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center text-[#16110d]">
          <span className="font-semibold leading-none tracking-tight" style={{ fontSize: size * 0.26 }}><CountUp value={`${score}%`} ms={1600} /></span>
          {size >= 80 && <span className="mt-0.5 text-gray-500" style={{ fontSize: Math.max(9, size * 0.085) }}>match</span>}
        </span>
      </div>
      {size >= 120 && <span className="whitespace-nowrap rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-900" aria-hidden>{tier(score)}</span>}
    </div>
  )
}
