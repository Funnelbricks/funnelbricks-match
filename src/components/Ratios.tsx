import Link from 'next/link'
import type { CompanyData } from '@/lib/company'
import { ratios } from '@/lib/ratios'

export function companyRatios(data: CompanyData) {
  return ratios({
    liked: Object.values(data.stats).reduce((n, s) => n + Number(s.liked), 0),
    matches: data.applicants.map(a => ({ ...a.stamps, status: a.status, vacancyId: a.vacancy.id })),
    vacancies: data.vacancies,
  })
}

// What to check when a step loses the most people
const ADVICE: Record<string, string> = {
  Match: 'De score of de vacature past niet. Kijk naar de eisen en de tekst.',
  Shortlist: 'Mensen matchen, maar er gebeurt niets mee. Loop de nieuwe matches door.',
  Gesprek: 'De shortlist groeit, maar er wordt niet gebeld, of mensen reageren niet.',
  Aanbod: 'Gesprekken leiden niet tot een aanbod. Scherp de selectie vooraf aan.',
  Hire: 'Aanbiedingen worden afgewezen: kijk naar salaris, proces en concurrentie.',
}

export function DropOff({ data }: { data: CompanyData }) {
  const { biggest } = companyRatios(data)
  if (!biggest) return null
  return (
    <Link href="/dashboard/candidates" className="card block p-4 mb-4 border-l-4 !border-green-500">
      <p className="font-medium">Grootste uitval: {biggest.from} → {biggest.to} ({biggest.lost}% valt weg)</p>
      <p className="text-sm text-gray-500 mt-1">{ADVICE[biggest.to]}</p>
    </Link>
  )
}

export default function Ratios({ data }: { data: CompanyData }) {
  const r = companyRatios(data)
  const c = r.counts
  const pct = (v: number | null) => (v === null ? '–' : `${v}%`)
  const tiles = [
    { label: 'Match rate', value: pct(r.matchRate), hint: `${c.matches} van ${c.liked} keer interesse. Nu is elke interesse direct een match.` },
    { label: 'Shortlist rate', value: pct(r.shortlistRate), hint: `${c.shortlist} van ${c.matches} matches` },
    { label: 'Interview rate', value: pct(r.interviewRate), hint: `${c.interview} van ${c.shortlist} op de shortlist` },
    {
      label: 'Offer acceptance',
      value: pct(r.offerAcceptance),
      hint: `${c.hired} ${c.hired === 1 ? 'hire' : 'hires'} van ${c.offer} aanbiedingen${r.openOffers ? `, ${r.openOffers} nog open` : ''}`,
      warn: r.offerAcceptance !== null && r.offerAcceptance < 80 ? 'Onder 80%: kijk naar salaris, proces of concurrentie' : '',
    },
    { label: 'Time to fill', value: r.timeToFill === null ? '–' : `${r.timeToFill} d`, hint: c.filled ? `Gemiddeld van live tot hire, ${c.filled} vacature(s)` : 'Nog geen hire' },
  ]

  return (
    <section aria-label="Ratio's" className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {tiles.map(t => (
        <div key={t.label} className="card p-4">
          <p className="text-sm text-gray-500">{t.label}</p>
          <p className={`text-3xl font-semibold mt-1 ${t.warn ? 'text-red-700' : ''}`}>{t.value}</p>
          <p className="text-xs text-gray-500 mt-1">{t.hint}</p>
          {t.warn && <p className="text-xs text-red-700 mt-1">{t.warn}</p>}
        </div>
      ))}
    </section>
  )
}
