'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import BottomNav from '@/components/BottomNav'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'
import { matchScore } from '@/lib/score'
import type { CandidateRow, VacancyRow } from '@/lib/types'

interface Row {
  id: string
  name: string
  role: string
  score: number
  lastMessage: string | null
  time: string
  unread: number
}

export default function MatchesPage() {
  const session = useSession()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    async function load(userId: string, isCompany: boolean, companyId: string | null, candidateId: string | null) {
      const { data, error } = await createClient()
        .from('matches')
        .select('id, matched_at, candidate_id, vacancy_id, candidates(*), vacancies(*, companies(name)), messages(content, created_at, read, sender_id)')
        .order('matched_at', { ascending: false })
      if (error) return setError(error.message)

      type M = {
        id: string
        matched_at: string
        candidate_id: string
        candidates: CandidateRow
        vacancies: VacancyRow
        messages: { content: string; created_at: string; read: boolean; sender_id: string }[]
      }
      setRows(
        (data as unknown as M[])
          .filter(m => (isCompany ? m.vacancies.company_id === companyId : m.candidate_id === candidateId))
          .map(m => {
          const last = [...m.messages].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
          return {
            id: m.id,
            name: isCompany ? m.candidates.name : (m.vacancies.companies?.name ?? 'Onbekend'),
            role: m.vacancies.title,
            score: matchScore(m.candidates, m.vacancies),
            lastMessage: last?.content ?? null,
            time: new Date(last?.created_at ?? m.matched_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }),
            unread: m.messages.filter(x => !x.read && x.sender_id !== userId).length,
          }
        }),
      )
    }
    load(session.userId, session.isCompany, session.companyId, session.candidateId)
  }, [session])

  const all = rows ?? []
  const totalUnread = all.reduce((sum, m) => sum + m.unread, 0)
  const filtered = filter === 'unread' ? all.filter(m => m.unread > 0) : all

  return (
    <div className="min-h-screen bg-gray-50 pb-28 max-w-2xl mx-auto">
      <header className="bg-gray-50 sticky top-0 z-10">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold">Matches</h1>
            {session?.isCompany ? (
              <Link href="/dashboard" className="text-sm text-gray-600">← Dashboard</Link>
            ) : (
              totalUnread > 0 && <span className="bg-green-500 text-white text-sm px-2 py-1 rounded-full">{totalUnread} nieuw</span>
            )}
          </div>
          <div className="flex gap-2">
            {(['all', 'unread'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  filter === f ? 'bg-black text-white' : 'bg-white text-gray-600'
                }`}
              >
                {f === 'all' ? `Alles (${all.length})` : `Ongelezen (${totalUnread})`}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="px-4 space-y-3">
        {filtered.map(match => (
          <Link key={match.id} href={`/chat?id=${match.id}`} className="card flex items-center gap-4 p-4 active:scale-[0.99] transition">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#f6a08f] to-[#8f78e0] flex items-center justify-center text-white text-xl font-bold">
              {match.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold truncate">{match.name}</h3>
                <span className="ml-auto bg-green-100 text-green-700 rounded-full px-2.5 py-1 text-sm font-medium">{match.score}%</span>
              </div>
              <p className="text-sm text-gray-500 truncate">{match.role}</p>
              {match.lastMessage && (
                <p className={`text-sm truncate mt-1 ${match.unread > 0 ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                  {match.lastMessage}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">{match.time}</p>
              {match.unread > 0 && (
                <div className="mt-1 w-5 h-5 bg-green-500 text-white text-xs rounded-full flex items-center justify-center ml-auto">
                  {match.unread}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>

      {session && !session.isCompany && <BottomNav force />}

      {error && <p className="p-4 text-red-500">{error}</p>}
      {!rows && !error && <p className="p-4 text-gray-500">Laden...</p>}
      {rows && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <p className="text-lg">Geen matches</p>
          {session && !session.isCompany && (
            <Link href="/swipe" className="text-green-600 font-medium mt-2 inline-block">Start met swipen →</Link>
          )}
        </div>
      )}
    </div>
  )
}
