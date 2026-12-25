'use client'

import Link from 'next/link'
import { useState } from 'react'
import Avatar from '@/components/Avatar'
import CountUp from '@/components/CountUp'
import DashboardShell from '@/components/DashboardShell'
import { ActiveFilters, SearchField, Segmented } from '@/components/Filters'
import Icon from '@/components/Icon'
import Inbox from '@/components/Inbox'
import { useCompany, type Applicant } from '@/lib/company'
import { STAGES, STAGE_DOT, ago } from '@/lib/types'
import { usePrefs } from '@/lib/use-prefs'

const delay = (step: number) => ({ '--step': step }) as React.CSSProperties
const href = (a: Applicant) => `/dashboard/candidates/view?id=${a.id}`
// Candidates still waiting for the company's first message
const waiting = (a: Applicant) => !a.messages.length && !['hired', 'rejected'].includes(a.status)

export default function CandidatesPage() {
  const { data, error, update } = useCompany()
  const [q, setQ] = useState('')
  const [vacancy, setVacancy] = useState('')
  const [minimum, setMinimum] = useState(0)
  const prefs = usePrefs()
  // null = follow the saved preference
  const [sortChoice, setSort] = useState<string | null>(null)
  const [viewChoice, setView] = useState<'board' | 'list' | null>(null)
  const sort = sortChoice ?? prefs.candidatesSort
  const view = viewChoice ?? prefs.candidatesView

  const all = data?.applicants ?? []
  const shown = all
    .filter(
      a =>
        (!vacancy || a.vacancy.id === vacancy) &&
        a.detail.score >= minimum &&
        `${a.candidate.name} ${a.candidate.location ?? ''} ${(a.candidate.skills ?? []).join(' ')}`.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => (sort === 'new' ? b.matched_at.localeCompare(a.matched_at) : sort === 'name' ? a.candidate.name.localeCompare(b.candidate.name) : b.detail.score - a.detail.score))
  const chips: [string, () => void][] = [
    ...(q ? [[`“${q}”`, () => setQ('')] as [string, () => void]] : []),
    ...(vacancy ? [[data?.vacancies.find(v => v.id === vacancy)?.title ?? 'Vacature', () => setVacancy('')] as [string, () => void]] : []),
    ...(minimum ? [[`Match ${minimum}%+`, () => setMinimum(0)] as [string, () => void]] : []),
  ]
  const open = all.filter(waiting)
  const move = (id: string, status: string) => update('matches', id, { status })

  const stageSelect = (a: Applicant) => (
    <select value={a.status} onChange={e => move(a.id, e.target.value)} aria-label={`Fase van ${a.candidate.name}`} className="px-3 py-1.5 text-xs font-medium">
      {STAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  )
  const chat = (a: Applicant) => (
    <Link href={`/chat?id=${a.id}`} aria-label={`Bericht aan ${a.candidate.name}`} className="relative w-9 h-9 shrink-0 rounded-full bg-gray-100 flex items-center justify-center">
      <Icon name="chat" className="w-4 h-4" />
      {a.messages.length > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full bg-black px-1 text-[10px] text-white flex items-center justify-center">{a.messages.length}</span>}
    </Link>
  )

  const card = (a: Applicant, i: number) => (
    <article
      key={a.id}
      draggable
      onDragStart={e => e.dataTransfer.setData('text/plain', a.id)}
      className="rise card !rounded-3xl p-3.5 space-y-3 cursor-grab transition-transform hover:-translate-y-0.5"
      style={delay(i)}
    >
      <Link href={href(a)} className="block space-y-3">
        <span className="flex items-center gap-3">
          <Avatar name={a.candidate.name} score={a.detail.score} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">{a.candidate.name}</span>
            <span className="block truncate text-xs text-gray-500">{a.vacancy.title}</span>
          </span>
        </span>
        <span className="flex items-baseline justify-between text-xs text-gray-500">
          <span className="truncate">{a.candidate.location || 'Onbekend'} · {ago(a.matched_at)}</span>
          <span className="shrink-0 text-sm font-semibold text-gray-900">{a.detail.score}%</span>
        </span>
        <span className="flex flex-wrap gap-1">
          {(a.candidate.skills ?? []).slice(0, 3).map(s => <span key={s} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px]">{s}</span>)}
        </span>
        {waiting(a) && <span className="block text-[11px] font-medium text-orange-600">● Nog geen bericht</span>}
        {a.note && <span className="block truncate text-[11px] text-gray-400">“{a.note}”</span>}
      </Link>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        {stageSelect(a)}
        {chat(a)}
      </div>
    </article>
  )

  return (
    <DashboardShell
      title="Kandidaten"
      subtitle="Sleep een kaart naar de volgende fase, of open hem voor alle details"
      company={data?.company.name}
      error={error}
      actions={<Segmented label="Weergave" value={view} onChange={setView} options={[['board', 'Bord'], ['list', 'Lijst']]} />}
    >
      {!data ? (
        <p className="text-gray-500">Laden...</p>
      ) : (
        <>
          <Inbox pending={data.pending} onAnswer={(id, status) => update('matches', id, { status })} />
          <section className="rise flex flex-wrap items-center gap-6 rounded-[24px] p-6 text-white bg-[linear-gradient(110deg,#ff8b66_0%,#ff5a33_45%,#8d81f3_100%)]">
            <div className="relative w-28 h-28 flex flex-col items-center justify-center">
              <div className="dial absolute inset-0" aria-hidden />
              <span className="text-3xl font-light"><CountUp value={all.length} /></span>
              <span className="text-[10px] text-white/90">in pipeline</span>
            </div>
            <div className="flex-1 min-w-60">
              <h2 className="text-xl font-semibold">{open.length ? `${open.length} ${open.length === 1 ? 'kandidaat wacht' : 'kandidaten wachten'} op je eerste bericht` : 'Iedereen heeft een bericht gehad'}</h2>
              <p className="text-sm text-white/90 mt-1">{all.filter(a => a.detail.score >= 90).length} kandidaten matchen 90% of hoger. Wie snel reageert, verliest minder mensen.</p>
            </div>
            {open[0] && (
              <Link href={href(open[0])} className="flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-medium text-gray-900 shadow-lg active:scale-95 transition">
                Start met {open[0].candidate.name.split(' ')[0]} <Icon name="arrow" className="w-4 h-4" />
              </Link>
            )}
          </section>

          <div className="my-4 grid grid-cols-3 lg:grid-cols-6 gap-3">
            {STAGES.map(([stage, label], i) => (
              <div key={stage} className="rise card !rounded-3xl px-4 py-3" style={delay(i)}>
                <p className="flex items-center gap-1.5 text-xs text-gray-500"><span className={`w-2 h-2 rounded-full ${STAGE_DOT[stage]}`} /> {label}</p>
                <p className="text-2xl font-semibold"><CountUp value={all.filter(a => a.status === stage).length} /></p>
              </div>
            ))}
          </div>

          <div className="card p-3 mb-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <SearchField value={q} onChange={setQ} placeholder="Zoek naam, skill of plaats" className="flex-1 min-w-56" />
              <select value={vacancy} onChange={e => setVacancy(e.target.value)} aria-label="Vacature" className="px-4 py-2.5 text-sm max-w-64">
                <option value="">Alle vacatures</option>
                {data.vacancies.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}
              </select>
              <Segmented label="Minimale match" value={minimum} onChange={setMinimum} options={[[0, 'Alle'], [70, '70%+'], [90, '90%+']]} />
              <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sorteren" className="px-4 py-2.5 text-sm">
                <option value="score">Beste match</option>
                <option value="new">Nieuwste</option>
                <option value="name">Naam A-Z</option>
              </select>
            </div>
            <ActiveFilters chips={chips} count={shown.length} noun={['kandidaat', 'kandidaten']} onReset={() => { setQ(''); setVacancy(''); setMinimum(0) }} />
          </div>

          {view === 'list' ? (
            <div className="card divide-y overflow-hidden">
              {shown.length === 0 && <p className="p-5 text-sm text-gray-500">Geen kandidaten.</p>}
              {shown.map(a => (
                <div key={a.id} className="flex flex-wrap items-center gap-3 p-4 hover:bg-gray-50">
                  <Link href={href(a)} className="flex flex-1 min-w-52 items-center gap-3">
                    <Avatar name={a.candidate.name} score={a.detail.score} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{a.candidate.name}</span>
                      <span className="block truncate text-xs text-gray-500">{a.vacancy.title} · {a.candidate.location} · {ago(a.matched_at)}</span>
                    </span>
                  </Link>
                  <span className="hidden xl:flex gap-1">
                    {(a.candidate.skills ?? []).slice(0, 3).map(s => <span key={s} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs">{s}</span>)}
                  </span>
                  <span className="w-12 text-right font-semibold">{a.detail.score}%</span>
                  {stageSelect(a)}
                  {chat(a)}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-4 items-start snap-x">
              {STAGES.map(([stage, label]) => {
                const column = shown.filter(a => a.status === stage)
                return (
                  <section
                    key={stage}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => move(e.dataTransfer.getData('text/plain'), stage)}
                    className="flex-1 min-w-52 snap-start rounded-[28px] bg-gray-100 p-2 space-y-2 min-h-72"
                  >
                    <h2 className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold">
                      <span className={`w-2 h-2 rounded-full ${STAGE_DOT[stage]}`} /> {label}
                      <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs text-gray-500">{column.length}</span>
                    </h2>
                    {column.map(card)}
                    {column.length === 0 && <p className="rounded-3xl border-2 border-dashed p-6 text-center text-xs text-gray-400">Sleep hierheen</p>}
                  </section>
                )
              })}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  )
}
