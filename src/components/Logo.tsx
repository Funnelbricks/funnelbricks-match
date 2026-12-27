import Wordmark from '@/components/Wordmark'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** The wordmark, or with name={false} the square app mark (public/logo.svg). */
export default function Logo({ name = true, size = 'w-8 h-8', className = 'h-7' }: { name?: boolean; size?: string; className?: string }) {
  if (name) return <Wordmark className={`${className} w-auto`} />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${BASE}/logo.svg`} alt="Workstr" className={size} />
}
