'use client'

import DashboardShell from '@/components/DashboardShell'
import { useCompany } from '@/lib/company'

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(r => r[1]))
  if (!rows.length) return <p className="text-sm text-gray-500">Nog geen gegevens.</p>
  return (
    <div className="space-y-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center gap-3 text-sm">
          <span className="w-32 truncate text-gray-600">{label}</span>
          <div className="flex-1 h-5 bg-gray-100 rounded"><div className="h-full bg-purple-500 rounded" style={{ width: `${(value / max) * 100}%` }} /></div>
          <span className="w-8 text-right font-medium">{value}</span>
        </div>
      ))}
    </div>
  )
}

const top = (words: string[]): [string, number][] => {
  const count = new Map<string, number>()
  words.forEach(w => count.set(w, (count.get(w) ?? 0) + 1))
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 6)
}

export default function AnalyticsPage() {
  const { data, error } = useCompany()
  const all = data?.applicants ?? []
  const stats = Object.values(data?.stats ?? {})
  const at = (...stages: string[]) => all.filter(a => stages.includes(a.status)).length
  const sections: [string, [string, number][]][] = [
    ['Funnel', [
      ['Gezien', stats.reduce((n, s) => n + Number(s.seen), 0)],
      ['Interesse', stats.reduce((n, s) => n + Number(s.liked), 0)],
      ['Matches', all.length],
      ['In gesprek +', at('interview', 'hired')],
      ['Aangenomen', at('hired')],
    ]],
    ['Matches per vacature', (data?.vacancies ?? []).map(v => [v.title, all.filter(a => a.vacancy.id === v.id).length])],
    ['Meest voorkomende skills bij kandidaten', top(all.flatMap(a => a.candidate.skills ?? []))],
    ['Vaakst ontbrekende skills', top(all.flatMap(a => a.detail.skillsDetail.filter(s => s.match === 'missing').map(s => s.skill)))],
  ]

  return (
    <DashboardShell title="Analytics" subtitle="Van weergave tot aanname, over alle vacatures" company={data?.company.name} error={error}>
      {!data ? (
        <p className="text-gray-500">Laden...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {sections.map(([title, rows]) => (
            <section key={title} className="bg-white border rounded-xl p-4">
              <h2 className="font-semibold mb-3">{title}</h2>
              <Bars rows={rows} />
            </section>
          ))}
          <section className="bg-white border rounded-xl p-4">
            <h2 className="font-semibold mb-1">Gemiddelde match score</h2>
            <p className="text-4xl font-bold text-purple-600">{all.length ? Math.round(all.reduce((n, a) => n + a.detail.score, 0) / all.length) : 0}%</p>
          </section>
        </div>
      )}
    </DashboardShell>
  )
}
