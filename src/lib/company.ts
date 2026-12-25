'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Stamps } from '@/lib/ratios'
import { matchDetail } from '@/lib/score'
import { useSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import type { CandidateRow, IdealRow, VacancyRow } from '@/lib/types'

export interface Company {
  id: string
  name: string
  description: string | null
  website: string | null
}

export interface Applicant {
  id: string
  status: string
  matched_at: string
  stamps: Stamps
  vacancy: VacancyRow
  candidate: CandidateRow & { user_id: string }
  messages: { id: string; sender_id: string; content: string; created_at: string; read: boolean }[]
  detail: ReturnType<typeof matchDetail>
  note: string
}

export interface CompanyData {
  company: Company
  vacancies: VacancyRow[]
  applicants: Applicant[]
  stats: Record<string, { seen: number; liked: number }>
}

/** Everything the dashboard pages show, loaded once per page. */
export function useCompany() {
  const session = useSession('company')
  const [data, setData] = useState<CompanyData | null>(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    if (!session?.companyId) return
    const supabase = createClient()
    const [company, vacancies, matches, ideals, notes, stats] = await Promise.all([
      supabase.from('companies').select('*').eq('id', session.companyId).single(),
      supabase.from('vacancies').select('*').eq('company_id', session.companyId).order('created_at', { ascending: false }),
      supabase.from('matches').select('id, status, matched_at, vacancy_id, shortlisted_at, interviewed_at, offered_at, hired_at, candidates(*), messages(*)'),
      supabase.from('ideal_candidates').select('*').eq('company_id', session.companyId),
      supabase.from('match_notes').select('*'),
      supabase.rpc('vacancy_stats'),
    ])
    const failed = company.error || vacancies.error || matches.error || ideals.error || notes.error || stats.error
    if (failed) return setError(failed.message)

    const byId = new Map((vacancies.data as VacancyRow[]).map(v => [v.id, v]))
    type M = Pick<Applicant, 'id' | 'status' | 'matched_at' | 'messages'> & Stamps & { vacancy_id: string; candidates: Applicant['candidate'] }
    setData({
      company: company.data as Company,
      vacancies: vacancies.data as VacancyRow[],
      // Only own vacancies: a recruiter can also be a candidate elsewhere
      applicants: (matches.data as unknown as M[])
        .filter(m => byId.has(m.vacancy_id))
        .map(m => ({
          id: m.id,
          status: m.status,
          matched_at: m.matched_at,
          stamps: { shortlisted_at: m.shortlisted_at, interviewed_at: m.interviewed_at, offered_at: m.offered_at, hired_at: m.hired_at },
          messages: m.messages,
          candidate: m.candidates,
          vacancy: byId.get(m.vacancy_id)!,
          detail: matchDetail(m.candidates, byId.get(m.vacancy_id)!, ideals.data as IdealRow[]),
          note: (notes.data as { match_id: string; note: string }[]).find(n => n.match_id === m.id)?.note ?? '',
        }))
        .sort((a, b) => b.detail.score - a.detail.score),
      stats: Object.fromEntries((stats.data as { vacancy_id: string; seen: number; liked: number }[]).map(s => [s.vacancy_id, s])),
    })
  }, [session])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch, state is set after await
    reload()
  }, [reload])

  async function update(table: 'vacancies' | 'matches' | 'companies', id: string, patch: object) {
    const { error } = await createClient().from(table).update(patch).eq('id', id)
    await reload()
    setError(error?.message ?? '')
    return !error
  }

  async function saveNote(matchId: string, note: string) {
    const { error } = await createClient().from('match_notes').upsert({ match_id: matchId, note }, { onConflict: 'match_id' })
    await reload()
    setError(error?.message ?? '')
    return !error
  }

  return { data, error, update, saveNote, reload, userId: session?.userId ?? '' }
}
