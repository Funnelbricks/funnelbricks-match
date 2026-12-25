'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import CountUp from '@/components/CountUp'
import Icon from '@/components/Icon'
import Logo from '@/components/Logo'
import Wave, { Dial } from '@/components/Wave'
import { matchScore } from '@/lib/score'
import { useSession } from '@/lib/session'
import { streak } from '@/lib/streak'
import { createClient } from '@/lib/supabase/client'
import { greeting, initials, type CandidateRow, type VacancyRow } from '@/lib/types'

interface Home {
  me: CandidateRow
  fresh: (VacancyRow & { score: number })[]
  matches: { id: string; company: string; title: string }[]
  streak: number
  saved: number
}

export default function HomePage() {
  const session = useSession('candidate')
  const [data, setData] = useState<Home | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, vacancies, swipes, matches, saved] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('vacancies').select('*, companies(name)').eq('status', 'active'),
        supabase.from('swipes').select('vacancy_id, created_at').eq('candidate_id', candidateId),
        supabase.from('matches').select('id, candidate_id, vacancies(title, companies(name))').eq('candidate_id', candidateId).order('matched_at', { ascending: false }),
        supabase.from('saved_vacancies').select('vacancy_id').eq('candidate_id', candidateId),
      ])
      const failed = me.error || vacancies.error || swipes.error || matches.error || saved.error
      if (failed) return setError(failed.message)
      const done = swipes.data as { vacancy_id: string; created_at: string }[]
      const seen = new Set(done.map(s => s.vacancy_id))
      setData({
        me: me.data as CandidateRow,
        fresh: (vacancies.data as VacancyRow[])
          .filter(v => !seen.has(v.id))
          .map(v => ({ ...v, score: matchScore(me.data as CandidateRow, v) }))
          .sort((a, b) => b.score - a.score),
        matches: (matches.data as unknown as { id: string; vacancies: { title: string; companies: { name: string } } }[]).map(m => ({ id: m.id, company: m.vacancies.companies.name, title: m.vacancies.title })),
        streak: streak(done.map(s => s.created_at)),
        saved: saved.data!.length,
      })
    }
    load(session.candidateId)
  }, [session])

  if (!data) return <p className="p-6 text-gray-500">{error || 'Laden...'}</p>

  const best = data.fresh[0]

  return (
    <div className="max-w-lg mx-auto p-4 pb-28 space-y-4">
      <header className="flex justify-between items-center">
        <Logo />
        <Link href="/profile" aria-label="Profiel" className="w-10 h-10 rounded-full bg-gradient-to-br from-[#f6a08f] to-[#8f78e0] text-white text-sm font-medium flex items-center justify-center">
          {initials(data.me.name)}
        </Link>
      </header>

      <Wave top={<div className="pt-8 pb-1"><Dial value={data.fresh.length} label="nieuwe vacatures voor jou" /></div>}>
        <h1 style={{ '--step': 3 } as React.CSSProperties} className="rise text-center text-2xl font-medium">{greeting()}, {data.me.name.split(' ')[0]}</h1>
        <p style={{ '--step': 4 } as React.CSSProperties} className="rise text-center text-sm text-white/80 mt-1">
          {best ? `Beste match: ${best.title} bij ${best.companies?.name}` : 'Je hebt alles gezien. Morgen weer nieuwe.'}
        </p>
        {best && (
          <div style={{ '--step': 5 } as React.CSSProperties} className="rise mt-4 flex items-center gap-3 text-sm">
            <span>Match</span>
            <div className="flex-1 h-1.5 rounded-full bg-white/30">
              <div className="grow h-full rounded-full bg-white" style={{ width: `${best.score}%` }} />
            </div>
            <span className="font-medium"><CountUp value={`${best.score}%`} /></span>
          </div>
        )}
      </Wave>

      <div style={{ '--step': 6 } as React.CSSProperties} className="rise flex justify-center gap-2 text-xs">
        {[`${data.streak} dagen streak`, `${data.matches.length} ${data.matches.length === 1 ? 'match' : 'matches'}`, `${data.saved} bewaard`].map(t => (
          <span key={t} className="bg-white rounded-full px-3 py-1.5">{t}</span>
        ))}
      </div>

      <Link href="/swipe" style={{ '--step': 7 } as React.CSSProperties} className="rise mx-auto flex w-fit items-center gap-2 bg-black text-white rounded-full px-7 py-3.5 font-medium">
        <Icon name="spark" /> Start met swipen
      </Link>

      <section style={{ '--step': 8 } as React.CSSProperties} className="rise card p-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="font-medium">Recente matches</h2>
          <Link href="/matches" className="text-sm text-gray-500">Alles</Link>
        </div>
        {data.matches.length === 0 && <p className="text-sm text-gray-500">Swipe naar rechts voor je eerste match.</p>}
        {data.matches.slice(0, 3).map(m => (
          <Link key={m.id} href={`/chat?id=${m.id}`} className="flex items-center gap-3 py-2">
            <span className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center text-sm">{m.company[0]}</span>
            <span className="flex-1 min-w-0">
              <span className="block font-medium truncate">{m.company}</span>
              <span className="block text-sm text-gray-500 truncate">{m.title}</span>
            </span>
            <Icon name="arrow" className="w-4 h-4 text-gray-400" />
          </Link>
        ))}
      </section>
    </div>
  )
}
