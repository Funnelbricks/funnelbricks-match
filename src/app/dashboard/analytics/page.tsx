'use client'

import { useState } from 'react'
import DashboardShell from '@/components/DashboardShell'
import Ratios, { DropOff, companyRatios } from '@/components/Ratios'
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

// Matches per week, oldest first
function Trend({ dates }: { dates: string[] }) {
  const [now] = useState(() => Date.now())
  const weeks = Array.from({ length: 8 }, (_, i) => dates.filter(d => Math.floor((now - Date.parse(d)) / (7 * 864e5)) === 7 - i).length)
  const max = Math.max(1, ...weeks)
  return (
    <div className="flex items-end gap-2 h-36" role="img" aria-label={`Matches per week: ${weeks.join(', ')}`}>
      {weeks.map((n, i) => (
        <div key={i} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
          <span className="text-xs font-medium">{n || ''}</span>
          <div className="w-full rounded-t-lg bg-purple-500" style={{ height: `${(n / max) * 80}%`, minHeight: 2 }} />
          <span className="text-[10px] text-gray-500">{i === 7 ? 'nu' : `-${7 - i}w`}</span>
        </div>
      ))}
    </div>
  )
}

export default function AnalyticsPage() {
  const { data, error } = useCompany()
  const all = data?.applicants ?? []
  const r = data && companyRatios(data)
  const sections: [string, [string, number][]][] = [
    ['Matches per vacature', (data?.vacancies ?? []).map(v => [v.title, all.filter(a => a.vacancy.id === v.id).length])],
    ['Meest voorkomende skills bij kandidaten', top(all.flatMap(a => a.candidate.skills ?? []))],
    ['Vaakst ontbrekende skills', top(all.flatMap(a => a.detail.skillsDetail.filter(s => s.match === 'missing').map(s => s.skill)))],
  ]

  return (
    <DashboardShell title="Analytics" subtitle="Van interesse tot hire, alle vacatures sinds de start" company={data?.company.name} error={error}>
      {!data || !r ? (
        <p className="text-gray-500">Laden...</p>
      ) : (
        <>
          <DropOff data={data} />
          <div className="mb-6">
            <Ratios data={data} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-4">
              <h2 className="font-semibold mb-3">Funnel en uitval per stap</h2>
              <div className="space-y-2">
                {r.steps.map(step => {
                  const worst = r.biggest?.to === step.label
                  return (
                    <div key={step.label} className="flex items-center gap-3 text-sm">
                      <span className="w-20 text-gray-600">{step.label}</span>
                      <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${worst ? 'bg-green-500' : 'bg-purple-500'}`} style={{ width: `${(step.value / Math.max(1, r.counts.liked, r.counts.matches)) * 100}%` }} />
                      </div>
                      <span className="w-8 text-right font-medium">{step.value}</span>
                      <span className={`w-14 text-right text-xs ${worst ? 'text-red-700 font-semibold' : 'text-gray-500'}`}>{step.lost === null ? '' : `-${step.lost}%`}</span>
                    </div>
                  )
                })}
              </div>
            </section>
            <section className="card p-4">
              <h2 className="font-semibold mb-3">Matches per week</h2>
              <Trend dates={all.map(a => a.matched_at)} />
            </section>
            {sections.map(([title, rows]) => (
              <section key={title} className="card p-4">
                <h2 className="font-semibold mb-3">{title}</h2>
                <Bars rows={rows} />
              </section>
            ))}
            <section className="card p-4">
              <h2 className="font-semibold mb-1">Gemiddelde match score</h2>
              <p className="text-4xl font-bold text-purple-600">{all.length ? Math.round(all.reduce((n, a) => n + a.detail.score, 0) / all.length) : 0}%</p>
            </section>
          </div>
        </>
      )}
    </DashboardShell>
  )
}
