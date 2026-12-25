import { useSyncExternalStore } from 'react'
import { DEFAULTS, PREFS_KEY, parsePrefs, type Prefs } from '@/lib/prefs'

let raw: string | null = null
let cached: Prefs = DEFAULTS

function read() {
  const next = localStorage.getItem(PREFS_KEY)
  if (next !== raw) {
    raw = next
    cached = parsePrefs(next)
  }
  return cached
}

// `storage` covers other tabs and the phone frame; `prefs` covers this document.
function subscribe(changed: () => void) {
  window.addEventListener('storage', changed)
  window.addEventListener('prefs', changed)
  return () => {
    window.removeEventListener('storage', changed)
    window.removeEventListener('prefs', changed)
  }
}

export const usePrefs = () => useSyncExternalStore(subscribe, read, () => DEFAULTS)

export function setPrefs(patch: Partial<Prefs>) {
  localStorage.setItem(PREFS_KEY, JSON.stringify({ ...read(), ...patch }))
  window.dispatchEvent(new Event('prefs'))
}
