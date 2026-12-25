'use client'

import Link from 'next/link'
import { useState } from 'react'
import DashboardShell from '@/components/DashboardShell'
import { useCompany } from '@/lib/company'
import { LEVEL_LABEL, REMOTE_LABEL, ago, salaryText } from '@/lib/types'

const STATUS: Record<string, [string, string]> = {
  active: ['Actief', 'bg-green-100 text-green-700'],
  paused: ['Gepauzeerd', 'bg-orange-100 text-orange-700'],
  closed: ['Gesloten', 'bg-gray-100 text-gray-500'],
  draft: ['Concept', 'bg-gray-100 text-gray-500'],
}

export default function VacanciesPage() {
  const { data, error, update } = useCompany()
  const [filter, setFilter] = useState('')
  const shown = (data?.vacancies ?? []).filter(v => !filter || v.status === filter)

  return (
    <DashboardShell
      title="Vacatures"
      subtitle="Beheer en volg je openstaande rollen"
      company={data?.company.name}
      error={error}
      actions={
        <>
          <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Status" className="border rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Alle statussen</option>
            <option value="active">Actief</option>
            <option value="paused">Gepauzeerd</option>
            <option value="closed">Gesloten</option>
          </select>
          <Link href="/dashboard/vacancies/new" className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium">+ Vacature</Link>
        </>
      }
    >
      {!data && <p className="text-gray-500">Laden...</p>}
      {data && shown.length === 0 && <p className="text-gray-500">Geen vacatures.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {shown.map(v => {
          const s = data!.stats[v.id] ?? { seen: 0, liked: 0 }
          const matches = data!.applicants.filter(a => a.vacancy.id === v.id)
          const [label, style] = STATUS[v.status] ?? STATUS.draft
          return (
            <article key={v.id} className="bg-white border rounded-xl p-4 space-y-3">
              <div className="flex gap-3 justify-between">
                <div className="min-w-0">
                  <h2 className="font-semibold truncate">{v.title}</h2>
                  <p className="text-sm text-gray-500">{v.location} · {REMOTE_LABEL[v.remote_type]} · {LEVEL_LABEL[v.experience_level]} · {salaryText(v.salary_min, v.salary_max)}</p>
                </div>
                <span className={`self-start text-xs font-medium px-2 py-1 rounded-full ${style}`}>{label}</span>
              </div>
              <div className="grid grid-cols-4 text-center bg-gray-50 rounded-lg py-2">
                {[['Gezien', s.seen], ['Interesse', s.liked], ['Matches', matches.length], ['Aangenomen', matches.filter(a => a.status === 'hired').length]].map(([k, n]) => (
                  <div key={k}>
                    <p className="font-bold">{n}</p>
                    <p className="text-xs text-gray-500">{k}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <Link href={`/dashboard/vacancies/new?id=${v.id}`} className="text-purple-600">Bewerken</Link>
                <button onClick={() => update('vacancies', v.id, { status: v.status === 'active' ? 'paused' : 'active' })} className="text-purple-600">
                  {v.status === 'active' ? 'Pauzeren' : 'Activeren'}
                </button>
                {v.status !== 'closed' && <button onClick={() => update('vacancies', v.id, { status: 'closed' })} className="text-gray-500">Sluiten</button>}
                <span className="ml-auto text-gray-400">{ago(v.created_at)} geleden</span>
              </div>
            </article>
          )
        })}
      </div>
    </DashboardShell>
  )
}
