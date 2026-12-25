'use client'

import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '@/components/CountUp'
import Icon from '@/components/Icon'
import Media from '@/components/Media'
import { isVideo } from '@/lib/media'

/** Full-bleed photos and videos, story style: tap left or right, photos move on by themselves. */
export default function Reel({ media, active, muted, onMuted }: { media: string[]; active: boolean; muted: boolean; onMuted: (muted: boolean) => void }) {
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  // A photo's five seconds only start once it is on screen
  const [loaded, setLoaded] = useState('')
  const src = media[at] ?? media[0]
  const many = media.length > 1

  // Only the video on screen plays
  useEffect(() => {
    const video = box.current?.querySelector('video')
    if (!video) return
    if (active && !reducedMotion()) video.play().catch(() => {})
    else video.pause()
  }, [active, src])

  function go(step: number) {
    setProgress(0)
    setAt((at + step + media.length) % media.length)
  }

  return (
    <div ref={box} className="absolute inset-0 bg-[#16110d]">
      <Media
        key={src}
        src={src}
        className={`absolute inset-0 w-full h-full object-cover ${isVideo(src) ? '' : 'drift'}`}
        autoPlay={active && !reducedMotion()}
        loop={!many}
        muted={muted}
        onLoad={() => setLoaded(src)}
        onEnded={() => go(1)}
        onTimeUpdate={e => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
      />
      {/* Fetch the next one ahead of time */}
      {many && <Media key={`next-${at}`} src={media[(at + 1) % media.length]} className="hidden" />}
      <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.55)_0%,transparent_22%,transparent_42%,rgb(0_0_0/0.85)_100%)]" />
      {many && (
        <>
          <button type="button" aria-label="Vorige foto of video" onClick={() => go(-1)} className="absolute inset-y-0 left-0 w-1/3 !rounded-none" />
          <button type="button" aria-label="Volgende foto of video" onClick={() => go(1)} className="absolute inset-y-0 right-0 w-2/3 !rounded-none" />
          <div className="absolute inset-x-3 top-6 flex gap-1" aria-hidden>
            {media.map((item, i) => (
              <span key={item + i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                {i < at && <span className="block h-full w-full bg-white" />}
                {i === at && (isVideo(item) ? (
                  <span className="block h-full bg-white" style={{ width: `${progress * 100}%` }} />
                ) : (
                  <span className="block h-full w-full bg-white" style={{ animation: 'grow 5s linear', animationPlayState: !active || loaded !== src ? 'paused' : 'running' }} onAnimationEnd={() => go(1)} />
                ))}
              </span>
            ))}
          </div>
        </>
      )}
      {isVideo(src) && (
        <button type="button" onClick={() => onMuted(!muted)} aria-label={muted ? 'Geluid aan' : 'Geluid uit'} aria-pressed={!muted} className="absolute right-3 top-24 z-10 w-11 h-11 rounded-full bg-black/45 text-white backdrop-blur flex items-center justify-center">
          <Icon name={muted ? 'muted' : 'sound'} />
        </button>
      )}
    </div>
  )
}
