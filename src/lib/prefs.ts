// No imports: the node test loads this file directly.
export const CALL_TIMES = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00']

export const DEFAULTS = {
  theme: 'light' as 'light' | 'dark' | 'system',
  textSize: 'normal' as 'small' | 'normal' | 'large',
  reduceMotion: false,
  enterSends: true,
  wallpaper: true,
  quickReplies: [] as string[],
  callTimes: ['10:00', '14:00', '16:00'],
  candidatesView: 'board' as 'board' | 'list',
  candidatesSort: 'score' as 'score' | 'new' | 'name',
}
export type Prefs = typeof DEFAULTS

export const PREFS_KEY = 'workstr-prefs'

/** Stored text → preferences. Anything broken or of the wrong type falls back to the default. */
export function parsePrefs(raw: string | null): Prefs {
  const out: Record<string, unknown> = { ...DEFAULTS }
  try {
    for (const [key, value] of Object.entries(JSON.parse(raw ?? '{}') ?? {})) {
      const fallback = out[key]
      if (fallback === undefined || typeof value !== typeof fallback || Array.isArray(value) !== Array.isArray(fallback)) continue
      out[key] = Array.isArray(value) ? value.filter(v => typeof v === 'string') : value
    }
  } catch {}
  if (!(out.callTimes as string[]).length) out.callTimes = DEFAULTS.callTimes
  return out as Prefs
}
