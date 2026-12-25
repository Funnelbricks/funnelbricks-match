'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'
import { matchScore } from '@/lib/score'
import type { CandidateRow, IdealRow, VacancyRow } from '@/lib/types'

interface Match {
  id: string
  status: string
  candidates: CandidateRow
  vacancy_id: string
  messages: { id: string }[]
}

const STATUS_LABEL: Record<string, string> = { active: 'Actief', paused: 'Gepauzeerd' }

export default function DashboardPage() {
  const session = useSession('company')
  const [data, setData] = useState<{ company: string; vacancies: VacancyRow[]; matches: Match[]; ideals: IdealRow[] } | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!session?.companyId) return
    const supabase = createClient()
    const [company, vacancies, matches, ideals] = await Promise.all([
      supabase.from('companies').select('name').eq('id', session.companyId).single(),
      supabase.from('vacancies').select('*').eq('company_id', session.companyId).order('created_at', { ascending: false }),
      supabase.from('matches').select('id, status, vacancy_id, candidates(*), messages(id)'),
      supabase.from('ideal_candidates').select('*').eq('company_id', session.companyId),
    ])
    const failed = company.error || vacancies.error || matches.error || ideals.error
    if (failed) return setError(failed.message)
    setData({
      company: company.data!.name,
      vacancies: vacancies.data!,
      matches: matches.data as unknown as Match[],
      ideals: ideals.data!,
    })
  }, [session])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch, state is set after await
    load()
  }, [load])

  async function setStatus(table: 'vacancies' | 'matches', id: string, status: string) {
    const { error } = await createClient().from(table).update({ status }).eq('id', id)
    if (error) return setError(error.message)
    load()
  }

  if (!data) return <p className="p-6 text-gray-500">{error || 'Laden...'}</p>

  // The signed-in user may also be a candidate elsewhere; keep only matches on own vacancies
  const vacancies = new Map(data.vacancies.map(v => [v.id, v]))
  const matches = data.matches
    .filter(m => vacancies.has(m.vacancy_id))
    .map(m => ({ ...m, vacancy: vacancies.get(m.vacancy_id)!, score: matchScore(m.candidates, vacancies.get(m.vacancy_id)!, data.ideals) }))
    .sort((a, b) => b.score - a.score)

  const stats = [
    ['Actieve vacatures', data.vacancies.filter(v => v.status === 'active').length],
    ['Matches', matches.length],
    ['In gesprek', matches.filter(m => m.status === 'matched' && m.messages.length > 0).length],
    ['Aangenomen', matches.filter(m => m.status === 'hired').length],
  ] as const

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b p-4 flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-bold mr-auto">{data.company}</h1>
        <Link href="/matches" className="text-sm text-gray-600 hover:text-black">Berichten</Link>
        <Link href="/dashboard/ideal-candidates" className="text-sm text-gray-600 hover:text-black">Ideale kandidaten</Link>
        <Link href="/settings" className="text-sm text-gray-600 hover:text-black">Instellingen</Link>
        <Link href="/dashboard/vacancies/new" className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium">+ Vacature</Link>
      </header>

      <main className="p-4 md:p-6 space-y-6">
        {error && <p className="text-red-500">{error}</p>}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(([label, value]) => (
            <div key={label} className="bg-white rounded-xl p-4 border">
              <p className="text-gray-500 text-sm">{label}</p>
              <p className="text-2xl font-bold mt-1">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <section className="lg:col-span-2 bg-white rounded-xl border divide-y">
            <h2 className="p-4 font-semibold">Kandidaten</h2>
            {matches.length === 0 && <p className="p-4 text-sm text-gray-500">Nog geen kandidaten. Plaats een vacature; zodra iemand naar rechts swipet zie je die hier.</p>}
            {matches.map(m => (
              <div key={m.id} className="p-4 flex flex-wrap items-center gap-3">
                <div className="mr-auto min-w-0">
                  <p className="font-medium">{m.candidates.name} <span className="text-purple-600">{m.score}%</span></p>
                  <p className="text-sm text-gray-500">{m.vacancy.title}{m.candidates.skills?.length ? ` · ${m.candidates.skills.join(', ')}` : ''}</p>
                </div>
                <Link href={`/chat?id=${m.id}`} className="text-sm text-purple-600 hover:underline">Chat</Link>
                <select
                  value={m.status}
                  onChange={e => setStatus('matches', m.id, e.target.value)}
                  aria-label={`Status van ${m.candidates.name}`}
                  className="text-sm border rounded-lg px-2 py-1"
                >
                  <option value="matched">Match</option>
                  <option value="hired">Aangenomen</option>
                  <option value="rejected">Afgewezen</option>
                </select>
              </div>
            ))}
          </section>

          <section className="bg-white rounded-xl border divide-y">
            <h2 className="p-4 font-semibold">Vacatures</h2>
            {data.vacancies.length === 0 && <p className="p-4 text-sm text-gray-500">Nog geen vacatures.</p>}
            {data.vacancies.map(v => (
              <div key={v.id} className="p-4 flex items-center gap-3">
                <div className="mr-auto min-w-0">
                  <p className="font-medium truncate">{v.title}</p>
                  <p className="text-sm text-gray-500">{STATUS_LABEL[v.status] ?? v.status}</p>
                </div>
                <button
                  onClick={() => setStatus('vacancies', v.id, v.status === 'active' ? 'paused' : 'active')}
                  className="text-sm text-purple-600 hover:underline"
                >
                  {v.status === 'active' ? 'Pauzeren' : 'Activeren'}
                </button>
              </div>
            ))}
          </section>
        </div>
      </main>
    </div>
  )
}
