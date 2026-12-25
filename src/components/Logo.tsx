const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Check-W mark (public/logo.svg) with the lowercase wordmark. */
export default function Logo({ name = true, size = 'w-8 h-8', text = 'text-xl' }: { name?: boolean; size?: string; text?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${BASE}/logo.svg`} alt={name ? '' : 'Workstr'} className={size} />
      {name && <span className={`font-bold tracking-tighter ${text}`}>workstr</span>}
    </span>
  )
}
