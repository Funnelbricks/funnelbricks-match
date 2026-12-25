'use client'

import Link from 'next/link'
import { useState } from 'react'
import CountUp from '@/components/CountUp'
import { ActiveFilters, SearchField, Segmented } from '@/components/Filters'
import DashboardShell from '@/components/DashboardShell'
import Icon from '@/components/Icon'
import VacancyOptimizer, { review } from '@/components/VacancyOptimizer'
import { useCompany } from '@/lib/company'
import { photo } from '@/lib/photo'
import { LEVEL_LABEL, REMOTE_LABEL, ago, initials, salaryText } from '@/lib/types'

const STATUS: Record<string, [string, string]> = {
  active: ['Actief', 'bg-teal-600'],
  paused: ['Gepauzeerd', 'bg-orange-500'],
  closed: ['Gesloten', 'bg-gray-400'],
  draft: ['Concept', 'bg-gray-400'],
}
const FILTERS = [['', 'Alle'], ['active', 'Actief'], ['paused', 'Gepauzeerd'], ['closed', 'Gesloten']] as const
const delay = (step: number) => ({ '--step': step }) as React.CSSProperties

function Ring({ value }: { value: number }) {
  return (
    <span className="relative flex w-12 h-12 shrink-0 items-center justify-center" role="img" aria-label={`Kwaliteit ${value} van 100`}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" className="stroke-gray-200" />
        <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" pathLength="100" strokeDasharray={`${value} 100`} className={`transition-all duration-1000 ${value >= 80 ? 'stroke-teal-600' : value >= 55 ? 'stroke-orange-500' : 'stroke-red-500'}`} />
      </svg>
      <span className="text-xs font-semibold">{value}</span>
    </span>
  )
}

export default function VacanciesPage() {
  const { data, error, update } = useCompany()
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('new')
  const [optimize, setOptimize] = useState<string[] | null>(null)

  const all = data?.vacancies ?? []
  const reviews = new Map(data ? all.map(v => [v.id, review(data, v)]) : [])
  const open = all.filter(v => v.status !== 'closed')
  const improvable = open.filter(v => reviews.get(v.id)!.suggestions.length)
  const quality = open.length ? Math.round(open.reduce((n, v) => n + reviews.get(v.id)!.score, 0) / open.length) : 0
  const count = (id: string) => data?.applicants.filter(a => a.vacancy.id === id).length ?? 0
  const shown = all.filter(v => (!filter || v.status === filter) && `${v.title} ${v.location} ${(v.skills ?? []).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
  if (sort === 'quality') shown.sort((a, b) => reviews.get(a.id)!.score - reviews.get(b.id)!.score)
  if (sort === 'matches') shown.sort((a, b) => count(b.id) - count(a.id))

  return (
    <DashboardShell
      title="Vacatures"
      subtitle="Beheer, verbeter en volg je openstaande rollen"
      company={data?.company.name}
      error={error}
      actions={
        <Link href="/dashboard/vacancies/new" className="bg-black text-white px-5 py-2.5 rounded-full text-sm font-medium">+ Vacature</Link>
      }
    >
      {!data ? (
        <p className="text-gray-500">Laden...</p>
      ) : (
        <div className="max-w-7xl">
          <section className="rise flex flex-wrap items-center gap-6 rounded-[24px] p-6 text-white bg-[linear-gradient(110deg,#ff8b66_0%,#ff5a33_45%,#8d81f3_100%)]">
            <div className="relative w-28 h-28 flex flex-col items-center justify-center">
              <div className="dial absolute inset-0" aria-hidden />
              <span className="text-3xl font-light"><CountUp value={quality} /></span>
              <span className="text-[10px] text-white/90">kwaliteit</span>
            </div>
            <div className="flex-1 min-w-60">
              <h2 className="text-xl font-semibold">
                {improvable.length ? `${improvable.length} ${improvable.length === 1 ? 'vacature kan' : 'vacatures kunnen'} beter` : 'Je vacatures zijn op orde'}
              </h2>
              <p className="text-sm text-white/90 mt-1">Workstr controleert skills, tekst, eisen en salaris en laat vooraf zien wat het met je matches doet.</p>
            </div>
            <button
              onClick={() => setOptimize(improvable.map(v => v.id))}
              disabled={!improvable.length}
              className="flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-medium text-gray-900 shadow-lg active:scale-95 transition disabled:opacity-60"
            >
              <Icon name="spark" className="w-4 h-4 text-green-500" fill /> Verbeter alle vacatures
            </button>
          </section>

          <div className="card p-3 my-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Segmented label="Status" value={filter} onChange={setFilter} options={FILTERS.map(([value, label]) => [value, label, value ? all.filter(v => v.status === value).length : all.length] as const)} />
              <SearchField value={q} onChange={setQ} placeholder="Zoek op functie, plaats of skill" className="flex-1 min-w-56" />
              <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sorteren" className="px-4 py-2.5 text-sm">
                <option value="new">Nieuwste</option>
                <option value="quality">Laagste kwaliteit</option>
                <option value="matches">Meeste matches</option>
              </select>
            </div>
            <ActiveFilters
              chips={[
                ...(filter ? [[STATUS[filter][0], () => setFilter('')] as [string, () => void]] : []),
                ...(q ? [[`“${q}”`, () => setQ('')] as [string, () => void]] : []),
              ]}
              count={shown.length}
              noun={['vacature', 'vacatures']}
              onReset={() => { setFilter(''); setQ('') }}
            />
          </div>

          {shown.length === 0 && <p className="text-gray-500">Geen vacatures.</p>}
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {shown.map((v, index) => {
              const s = data.stats[v.id] ?? { seen: 0, liked: 0 }
              const applicants = data.applicants.filter(a => a.vacancy.id === v.id)
              const r = reviews.get(v.id)!
              const [label, dot] = STATUS[v.status] ?? STATUS.draft
              return (
                <article key={v.id} className="rise card relative overflow-hidden flex flex-col cursor-pointer transition-transform hover:-translate-y-1" style={delay(index)}>
                  <div className="relative h-28">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo(v.id)} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium">
                      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} /> {label}
                    </span>
                    <span className="absolute bottom-3 left-4 right-4 text-white">
                      <span className="block text-lg font-semibold truncate">{v.title}</span>
                      <span className="block text-xs text-white/90 truncate">{v.location} · {REMOTE_LABEL[v.remote_type]} · {LEVEL_LABEL[v.experience_level]}</span>
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <Ring value={r.score} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{salaryText(v.salary_min, v.salary_max)}</p>
                        <p className="text-xs text-gray-500">{r.suggestions.length ? `${r.suggestions.length} ${r.suggestions.length === 1 ? 'verbetering' : 'verbeteringen'} mogelijk` : 'Op orde'}</p>
                      </div>
                      <div className="flex -space-x-2" aria-label={`${applicants.length} matches`}>
                        {applicants.slice(0, 3).map(a => (
                          <span key={a.id} title={`${a.candidate.name} · ${a.detail.score}%`} className="w-8 h-8 rounded-full border-2 border-white bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] text-[10px] font-medium text-white flex items-center justify-center">
                            {initials(a.candidate.name)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(v.skills ?? []).map(skill => (
                        <span key={skill} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs">{skill}{(v.must_have_skills ?? []).includes(skill) ? ' *' : ''}</span>
                      ))}
                    </div>

                    <div className="mt-auto grid grid-cols-4 divide-x text-center">
                      {[['Gezien', s.seen], ['Interesse', s.liked], ['Matches', applicants.length], ['Hires', applicants.filter(a => a.status === 'hired').length]].map(([k, n]) => (
                        <div key={k}>
                          <p className="text-lg font-semibold">{n}</p>
                          <p className="text-[11px] text-gray-500">{k}</p>
                        </div>
                      ))}
                    </div>

                    <div className="relative z-10 flex flex-wrap items-center gap-2 border-t pt-3">
                      <button onClick={() => setOptimize([v.id])} disabled={!r.suggestions.length} className="flex items-center gap-1.5 rounded-full bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
                        <Icon name="spark" className="w-3.5 h-3.5" fill /> Verbeter
                      </button>
                      <Link href={`/dashboard/vacancies/view?id=${v.id}`} className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium">Openen</Link>
                      <button onClick={() => update('vacancies', v.id, { status: v.status === 'active' ? 'paused' : 'active' })} className="rounded-full px-3 py-2 text-sm text-gray-600">
                        {v.status === 'active' ? 'Pauzeren' : 'Activeren'}
                      </button>
                      {v.status !== 'closed' && <button onClick={() => update('vacancies', v.id, { status: 'closed' })} className="rounded-full px-2 py-2 text-sm text-gray-400">Sluiten</button>}
                    </div>
                    <p className="text-[11px] text-gray-400">Geplaatst {ago(v.created_at)} geleden</p>
                  </div>
                  {/* stretched over the card; the action row sits above it */}
                  <Link href={`/dashboard/vacancies/view?id=${v.id}`} aria-label={`${v.title} openen`} className="absolute inset-0" tabIndex={-1} />
                </article>
              )
            })}
          </div>
        </div>
      )}
      {data && optimize && (
        <VacancyOptimizer data={data} vacancies={all.filter(v => optimize.includes(v.id))} onClose={() => setOptimize(null)} onApply={(id, patch) => update('vacancies', id, patch)} />
      )}
    </DashboardShell>
  )
}
