// No imports: the node test loads this file directly.
/** What is left of the 72 hours, in words. */
export function timeLeft(respondBy: string, now = Date.now()) {
  const hours = Math.ceil((Date.parse(respondBy) - now) / 36e5)
  if (hours <= 0) return 'te laat'
  return hours > 48 ? `nog ${Math.ceil(hours / 24)} dagen` : `nog ${hours} uur`
}

/** The promise a candidate sees on a vacancy. Too little history: the promise itself. */
export function responseLabel(stats?: { on_time: number; total: number }) {
  const total = Number(stats?.total ?? 0)
  if (total < 3) return 'Antwoordt binnen 72 uur'
  return `${Math.round((Number(stats!.on_time) / total) * 100)}% op tijd beantwoord`
}
