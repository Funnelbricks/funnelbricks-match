'use client'

import { useEffect, useState } from 'react'

export const reducedMotion = () => typeof window !== 'undefined' && (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('still'))

/** Counts from 0 to the number in `value` ("99%" keeps its suffix) on a soft ease-out. */
export default function CountUp({ value, ms = 1200 }: { value: React.ReactNode; ms?: number }) {
  const [, digits, suffix] = String(value).match(/^(\d+)(.*)$/) ?? []
  const target = Number(digits ?? 0)
  const [n, setN] = useState(0)

  useEffect(() => {
    const duration = reducedMotion() ? 0 : ms
    const start = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1
      setN(Math.round(target * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    })
    // Frames pause in background tabs; never leave a half-counted score behind
    const done = setTimeout(() => setN(target), duration + 100)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(done)
    }
  }, [target, ms])

  return digits ? <span className="tabular-nums">{n}{suffix}</span> : <>{value}</>
}
