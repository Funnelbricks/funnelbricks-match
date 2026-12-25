'use client'

import { useEffect } from 'react'
import { usePrefs } from '@/lib/use-prefs'

const SIZE = { small: '93.75%', normal: '', large: '112.5%' }

/** Puts the display preferences on <html>. */
export default function Appearance() {
  const { theme, textSize, reduceMotion } = usePrefs()

  useEffect(() => {
    const root = document.documentElement
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const paint = () => root.classList.toggle('dark', theme === 'dark' || (theme === 'system' && system.matches))
    paint()
    root.classList.toggle('still', reduceMotion)
    root.style.fontSize = SIZE[textSize]
    system.addEventListener('change', paint)
    return () => system.removeEventListener('change', paint)
  }, [theme, textSize, reduceMotion])

  return null
}
