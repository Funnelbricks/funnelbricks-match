import CountUp from '@/components/CountUp'

/** Coral card with the lavender wave panel: the signature surface of the app. */
export default function Wave({ top, children, className = '' }: { top?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rise rounded-[28px] overflow-hidden text-white bg-gradient-to-b from-[#f6a08f] via-[#ef6350] to-[#ee4f3a] ${className}`}>
      {top}
      <div className="wave-up px-2 pb-2">
        <svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden className="block w-full h-9 -mb-px">
          <path d="M0 14V7C0 3 3 0 9 0C25 0 31 11 51 11C71 11 77 2 91 2C97 2 100 5 100 9V14Z" fill="#bcb1ea" />
        </svg>
        <div className="rounded-b-[22px] px-4 pb-4 bg-gradient-to-b from-[#bcb1ea] to-[#8f78e0]">{children}</div>
      </div>
    </div>
  )
}

export function Dial({ value, label, size = 'w-44 h-44' }: { value: React.ReactNode; label: string; size?: string }) {
  return (
    <div className={`relative mx-auto ${size} flex flex-col items-center justify-center`}>
      <div className="dial absolute inset-0" aria-hidden />
      <span className="text-5xl font-medium tracking-tight"><CountUp value={value} /></span>
      <span className="text-xs text-white/85 mt-1 max-w-[70%] text-center leading-tight">{label}</span>
    </div>
  )
}
