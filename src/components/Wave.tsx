import CountUp from '@/components/CountUp'

/** The lavender panel with the two shoulders, used on coral cards and on photos. */
export function WavePanel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`wave-up px-2 pb-2 ${className}`}>
      <svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden className="block w-full h-9 -mb-px">
        <path d="M0 14V8C0 3 4 0 11 0C27 0 32 10 50 10C68 10 73 0 89 0C96 0 100 3 100 8V14Z" fill="#b4a6f2" />
        <path d="M0 8C0 3 4 0 11 0C27 0 32 10 50 10C68 10 73 0 89 0C96 0 100 3 100 8" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="rounded-b-[20px] px-4 pb-4 bg-gradient-to-b from-[#b4a6f2] to-[#8d81f3]">{children}</div>
    </div>
  )
}

/** Coral card with the wave panel: the signature surface of the app. */
export default function Wave({ top, children, footer, className = '' }: { top?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  return (
    <div className={`rise rounded-[24px] overflow-hidden text-white bg-[radial-gradient(120%_70%_at_12%_0%,#ffd3bd_0%,#ff8b66_32%,#ff6238_62%,#ff5a33_100%)] ${className}`}>
      {top}
      <WavePanel>{children}</WavePanel>
      {footer}
    </div>
  )
}

export function Dial({ value, label, size = 'w-44 h-44' }: { value: React.ReactNode; label: string; size?: string }) {
  return (
    <div className={`relative mx-auto ${size} flex flex-col items-center justify-center`}>
      <div className="dial absolute inset-0" aria-hidden />
      <div className="absolute inset-3 rounded-full border border-white/35" aria-hidden />
      <span className="text-5xl font-light tracking-tight"><CountUp value={value} /></span>
      <span className="text-xs text-white/90 mt-1 max-w-[70%] text-center leading-tight">{label}</span>
    </div>
  )
}
