/** Consecutive days with a swipe, counting back from today (or yesterday, so it does not reset overnight). */
export function streak(dates: string[], now = new Date()) {
  const days = new Set(dates.map(d => new Date(d).toDateString()))
  const cursor = new Date(now)
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  let n = 0
  while (days.has(cursor.toDateString())) {
    n++
    cursor.setDate(cursor.getDate() - 1)
  }
  return n
}
