// No imports: the node test loads this file directly.
const ORDER = ['matched', 'shortlist', 'interview', 'offer', 'hired']
const STAMPS = ['shortlisted_at', 'interviewed_at', 'offered_at', 'hired_at'] as const

export type Stamps = Partial<Record<(typeof STAMPS)[number], string | null>>

/** Demo counterpart of the database trigger: which moments change when a match moves to `status`. */
export function stageStamps(old: Stamps, status: string, now = new Date().toISOString()): Stamps {
  const reached = ORDER.indexOf(status)
  if (reached < 0) return {}
  return Object.fromEntries(STAMPS.map((key, i) => [key, reached > i ? (old[key] ?? now) : null]))
}

export interface FunnelInput {
  liked: number
  matches: (Stamps & { vacancyId: string; status: string })[]
  vacancies: { id: string; created_at: string }[]
}

const rate = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null)

export function ratios({ liked, matches, vacancies }: FunnelInput) {
  const count = (key: (typeof STAMPS)[number]) => matches.filter(m => m[key]).length
  const shortlist = count('shortlisted_at')
  const interview = count('interviewed_at')
  const offer = count('offered_at')
  const hired = count('hired_at')

  const steps = ([['Interesse', liked], ['Match', matches.length], ['Shortlist', shortlist], ['Gesprek', interview], ['Aanbod', offer], ['Hire', hired]] as const).map(
    ([label, value], i, all) => ({ label, value, lost: i && all[i - 1][1] ? Math.max(0, 100 - rate(value, all[i - 1][1])!) : null }),
  )
  const biggest = steps.reduce<number>((best, s, i) => (s.lost && s.lost > (steps[best]?.lost ?? 0) ? i : best), 0)

  // ponytail: "live" = created_at; add a published_at column once drafts exist
  const fill = vacancies.flatMap(v => {
    const hires = matches.filter(m => m.vacancyId === v.id && m.hired_at).map(m => Date.parse(m.hired_at!))
    return hires.length ? [(Math.min(...hires) - Date.parse(v.created_at)) / 864e5] : []
  })

  return {
    matchRate: rate(matches.length, liked),
    shortlistRate: rate(shortlist, matches.length),
    interviewRate: rate(interview, shortlist),
    offerAcceptance: rate(hired, offer),
    timeToFill: fill.length ? Math.round(fill.reduce((a, b) => a + b, 0) / fill.length) : null,
    counts: { liked, matches: matches.length, shortlist, interview, offer, hired, filled: fill.length },
    openOffers: matches.filter(m => m.status === 'offer').length,
    steps,
    biggest: biggest ? { from: steps[biggest - 1].label, to: steps[biggest].label, lost: steps[biggest].lost! } : null,
  }
}
