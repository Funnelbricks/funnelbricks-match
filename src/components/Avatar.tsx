import { initials } from '@/lib/types'

/** Initials inside a ring that shows the match score. */
export default function Avatar({ name, score, size = 'w-12 h-12' }: { name: string; score: number; size?: string }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center ${size}`}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="16.5" fill="none" strokeWidth="2.5" className="stroke-gray-200" />
        <circle cx="18" cy="18" r="16.5" fill="none" strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} className={score >= 90 ? 'stroke-teal-600' : score >= 70 ? 'stroke-purple-500' : 'stroke-orange-500'} />
      </svg>
      <span className="absolute inset-[5px] rounded-full bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] text-white text-xs font-semibold flex items-center justify-center">{initials(name)}</span>
    </span>
  )
}
