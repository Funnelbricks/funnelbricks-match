'use client'

import { useEffect, useState, type ComponentPropsWithoutRef } from 'react'
import { isVideo } from '@/lib/media'
import { storedMedia } from '@/lib/media-store'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

function useMediaUrl(src: string) {
  const [local, setLocal] = useState('')
  useEffect(() => {
    if (!src.startsWith('local:')) return
    let url = ''
    let gone = false
    storedMedia(src).then(file => {
      if (file && !gone) setLocal((url = URL.createObjectURL(file)))
    })
    return () => {
      gone = true
      URL.revokeObjectURL(url)
    }
  }, [src])
  if (src.startsWith('local:')) return local
  return src.startsWith('/') && !src.startsWith(`${BASE}/`) ? BASE + src : src
}

/** A photo or a video, whichever the file is. */
export default function Media({ src, className, onLoad, ...video }: { src: string; onLoad?: () => void } & Omit<ComponentPropsWithoutRef<'video'>, 'src' | 'onLoad'>) {
  const url = useMediaUrl(src)
  if (!url) return <span className={`block bg-gray-200 ${className}`} />
  if (isVideo(src)) return <video src={video.autoPlay === undefined ? `${url}#t=0.5` : url} muted playsInline preload="metadata" className={className} {...video} />
  // A cached photo can be complete before React listens, so check on mount too
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={el => { if (el?.complete) onLoad?.() }} onLoad={onLoad} src={url} alt="" draggable={false} className={className} />
}
