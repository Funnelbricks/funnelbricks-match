'use client'

import { useState } from 'react'
import ApplicantSheet from '@/components/ApplicantSheet'
import { ActiveFilters, SearchField, Segmented } from '@/components/Filters'
import DashboardShell from '@/components/DashboardShell'
import { useCompany, type Applicant } from '@/lib/company'
import { STAGES, initials } from '@/lib/types'

export default function CandidatesPage() {
  const { data, error, update, saveNote } = useCompany()
  const [q, setQ] = useState('')
  const [vacancy, setVacancy] = useState('')
  const [minimum, setMinimum] = useState(0)
  const [sort, setSort] = useState('score')
  const [view, setView] = useState<'board' | 'list'>('board')
  const [openId, setOpenId] = useState('')

  const shown = (data?.applicants ?? [])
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
  const open = data?.applicants.find(a => a.id === openId)
  const move = (id: string, status: string) => update('matches', id, { status })

  const card = (a: Applicant) => (
    <div key={a.id} draggable onDragStart={e => e.dataTransfer.setData('text/plain', a.id)} className="card p-3 cursor-grab">
      <button onClick={() => setOpenId(a.id)} className="w-full text-left flex gap-3">
        <span className="w-9 h-9 shrink-0 bg-gray-100 rounded-full flex items-center justify-center text-sm font-medium text-gray-600">{initials(a.candidate.name)}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-medium truncate">{a.candidate.name}</span>
          <span className="block text-xs text-gray-500 truncate">{a.vacancy.title}</span>
        </span>
        <span className="text-sm font-semibold text-purple-600">{a.detail.score}%</span>
      </button>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
        {a.messages.length > 0 && <span>💬 {a.messages.length}</span>}
        {a.note && <span title={a.note}>📝</span>}
        <select value={a.status} onChange={e => move(a.id, e.target.value)} aria-label={`Fase van ${a.candidate.name}`} className="ml-auto px-3 py-1.5">
          {STAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
    </div>
  )

  return (
    <DashboardShell
      title="Kandidaten"
      subtitle="Sleep een kaart naar de volgende fase"
      company={data?.company.name}
      error={error}
      actions={<Segmented label="Weergave" value={view} onChange={setView} options={[['board', 'Bord'], ['list', 'Lijst']]} />}
    >
      <div className="card p-3 mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <SearchField value={q} onChange={setQ} placeholder="Zoek naam, skill of plaats" className="flex-1 min-w-56" />
          <select value={vacancy} onChange={e => setVacancy(e.target.value)} aria-label="Vacature" className="px-4 py-2.5 text-sm max-w-64">
            <option value="">Alle vacatures</option>
            {data?.vacancies.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}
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
      {!data ? (
        <p className="text-gray-500">Laden...</p>
      ) : view === 'list' ? (
        <div className="space-y-2 max-w-3xl">{shown.map(card)}</div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 items-start snap-x">
          {STAGES.map(([stage, label]) => {
            const column = shown.filter(a => a.status === stage)
            return (
              <section
                key={stage}
                onDragOver={e => e.preventDefault()}
                onDrop={e => move(e.dataTransfer.getData('text/plain'), stage)}
                className="w-64 shrink-0 snap-start bg-gray-100 rounded-xl p-2 space-y-2 min-h-40"
              >
                <h2 className="px-2 py-1 text-sm font-semibold flex justify-between">
                  {label} <span className="text-gray-400">{column.length}</span>
                </h2>
                {column.map(card)}
              </section>
            )
          })}
        </div>
      )}
      {open && <ApplicantSheet key={open.id} applicant={open} onClose={() => setOpenId('')} onStage={s => move(open.id, s)} onNote={n => saveNote(open.id, n)} />}
    </DashboardShell>
  )
}
