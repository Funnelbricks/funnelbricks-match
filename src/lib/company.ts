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
  kvk: string | null
  plan: string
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

/** Someone showed interest; who they are stays hidden until the company says yes. */
export interface Interest {
  id: string
  vacancy: VacancyRow
  candidate: CandidateRow
  respondBy: string
  answers: string[]
  detail: ReturnType<typeof matchDetail>
}

export interface CompanyData {
  pending: Interest[]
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
    const [company, vacancies, matches, ideals, notes, stats, anonymous] = await Promise.all([
      supabase.from('companies').select('*').eq('id', session.companyId).single(),
      supabase.from('vacancies').select('*').eq('company_id', session.companyId).order('created_at', { ascending: false }),
      supabase.from('matches').select('id, status, matched_at, vacancy_id, respond_by, accepted_at, answers, shortlisted_at, interviewed_at, offered_at, hired_at, candidates(*), messages(*)'),
      supabase.from('ideal_candidates').select('*').eq('company_id', session.companyId),
      supabase.from('match_notes').select('*'),
      supabase.rpc('vacancy_stats'),
      supabase.rpc('pending_applicants'),
    ])
    const failed = company.error || vacancies.error || matches.error || ideals.error || notes.error || stats.error || anonymous.error
    if (failed) return setError(failed.message)

    const byId = new Map((vacancies.data as VacancyRow[]).map(v => [v.id, v]))
    type M = Pick<Applicant, 'id' | 'status' | 'matched_at' | 'messages'> & Stamps & { vacancy_id: string; candidates: Applicant['candidate']; accepted_at: string | null; respond_by: string; answers: string[] | null }
    const hidden = new Map((anonymous.data as (CandidateRow & { match_id: string })[]).map(c => [c.match_id, c]))
    const own = (matches.data as unknown as M[]).filter(m => byId.has(m.vacancy_id))
    setData({
      pending: own
        .filter(m => m.status === 'pending' && hidden.has(m.id))
        .map(m => {
          const candidate = { ...hidden.get(m.id)!, id: m.id, name: `Kandidaat ${m.id.slice(-4).toUpperCase()}`, summary: null, cv_url: null, linkedin_url: null, photo_url: null }
          return { id: m.id, vacancy: byId.get(m.vacancy_id)!, candidate, respondBy: m.respond_by, answers: m.answers ?? [], detail: matchDetail(candidate, byId.get(m.vacancy_id)!, ideals.data as IdealRow[]) }
        })
        .sort((a, b) => a.respondBy.localeCompare(b.respondBy)),
      company: company.data as Company,
      vacancies: vacancies.data as VacancyRow[],
      // Only own vacancies: a recruiter can also be a candidate elsewhere
      applicants: own
        .filter(m => m.accepted_at && m.candidates)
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
