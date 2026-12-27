'use client'

import { reducedMotion } from '@/components/CountUp'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Silent looping background video; with reduced motion only the still frame shows. */
export default function HeroVideo({ name, className }: { name: string; className?: string }) {
  return (
    <video
      // React leaves `muted` out of the HTML, so set it here or browsers refuse to autoplay
      ref={video => {
        if (!video || reducedMotion()) return
        video.muted = true
        video.play().catch(() => {})
      }}
      src={`${BASE}/videos/${name}.mp4`}
      poster={`${BASE}/videos/${name}.jpg`}
      loop
      muted
      playsInline
      aria-hidden
      className={className}
    />
  )
}
