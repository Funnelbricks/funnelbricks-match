// No imports: the node test loads this file directly.
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

export const defaultReplies = (company: boolean) =>
  company ? ['Hoi! Leuk je profiel te zien.', 'Heb je deze week tijd om te bellen?'] : ['Hoi! Ik ben erg geïnteresseerd.', 'Kun je meer vertellen over het team?']

/** WhatsApp-style day label: Vandaag, Gisteren, weekday within a week, otherwise the date. */
export function dayLabel(iso: string, now = new Date()) {
  const date = new Date(iso)
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameDay(date, now)) return 'Vandaag'
  if (sameDay(date, yesterday)) return 'Gisteren'
  const recent = now.getTime() - date.getTime() < 6 * 864e5
  return date.toLocaleDateString('nl-NL', recent ? { weekday: 'long' } : { day: 'numeric', month: 'short', year: 'numeric' })
}

export const clock = (iso: string) => new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })

/** Time today, day label otherwise: what the chat list shows. */
export const listTime = (iso: string, now = new Date()) => (dayLabel(iso, now) === 'Vandaag' ? clock(iso) : dayLabel(iso, now))
