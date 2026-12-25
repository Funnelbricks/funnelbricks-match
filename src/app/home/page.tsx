'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import CountUp from '@/components/CountUp'
import Icon from '@/components/Icon'
import Loading from '@/components/Loading'
import Logo from '@/components/Logo'
import Wave, { Dial } from '@/components/Wave'
import Media from '@/components/Media'
import { timeLeft } from '@/lib/deadline'
import { cover } from '@/lib/photo'
import { matchScore } from '@/lib/score'
import { useSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import { ago, greeting, initials, type CandidateRow, type VacancyRow } from '@/lib/types'

interface Match {
  id: string
  matched_at: string
  status: string
  accepted_at: string | null
  respond_by: string
  vacancies: { id: string; title: string; media?: string[]; companies: { name: string } }
  messages: { sender_id: string; read: boolean; created_at: string }[]
}

interface Home {
  me: CandidateRow
  fresh: (VacancyRow & { score: number })[]
  matches: Match[]
  saved: number
}

const delay = (step: number) => ({ '--step': step }) as React.CSSProperties
const ROUND = 'w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center'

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
        supabase.from('swipes').select('vacancy_id').eq('candidate_id', candidateId),
        supabase.from('matches').select('id, matched_at, status, accepted_at, respond_by, vacancies(id, title, media, companies(name)), messages(sender_id, read, created_at)').eq('candidate_id', candidateId).order('matched_at', { ascending: false }),
        supabase.from('saved_vacancies').select('vacancy_id').eq('candidate_id', candidateId),
      ])
      const failed = me.error || vacancies.error || swipes.error || matches.error || saved.error
      if (failed) return setError(failed.message)
      const seen = new Set((swipes.data as { vacancy_id: string }[]).map(s => s.vacancy_id))
      setData({
        me: me.data as CandidateRow,
        fresh: (vacancies.data as VacancyRow[])
          .filter(v => !seen.has(v.id))
          .map(v => ({ ...v, score: matchScore(me.data as CandidateRow, v) }))
          .sort((a, b) => b.score - a.score),
        matches: matches.data as unknown as Match[],
        saved: saved.data!.length,
      })
    }
    load(session.candidateId)
  }, [session])

  if (!data || !session) return <Loading error={error} />

  const { fresh, matches } = data
  const best = fresh[0]?.score ?? 0
  const average = fresh.length ? Math.round(fresh.reduce((n, v) => n + v.score, 0) / fresh.length) : 0
  const unread = matches.reduce((n, m) => n + m.messages.filter(x => !x.read && x.sender_id !== session.userId).length, 0)
  // Track runs from 40% to 100%
  const position = Math.max(0, Math.min(100, ((best - 40) / 60) * 100))
  const accepted = matches.filter(m => m.accepted_at).length
  const waiting = matches.filter(m => m.status === 'pending').length
  const chips = [
    [accepted, 'Matches', '/matches'],
    [waiting, 'Wacht', '/home'],
    [unread, 'Berichten', '/matches'],
    [data.saved, 'Bewaard', '/swipe'],
  ] as const

  return (
    <div className="max-w-lg mx-auto px-4 pt-3 pb-28">
      <header className="flex justify-between items-center mb-4">
        <Link href="/" aria-label="Workstr startpagina"><Logo size="w-9 h-9" name={false} /></Link>
        <div className="flex gap-2">
          <Link href="/matches" aria-label="Agenda en matches" className={ROUND}><Icon name="calendar" /></Link>
          <Link href="/profile" aria-label="Profiel" className={`${ROUND} !bg-[#16110d] text-white text-sm font-medium`}>{initials(data.me.name)}</Link>
        </div>
      </header>

      <Wave
        top={<div className="pt-9 pb-2"><Dial value={fresh.length} label="nieuwe vacatures voor jou" size="w-48 h-48" /></div>}
        footer={
          <div style={delay(7)} className="rise flex justify-center gap-1.5 px-2 pb-3 pt-1">
            {chips.map(([n, label, href]) => (
              <Link key={label} href={href} className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-1.5 text-[11px] whitespace-nowrap">
                <span className="min-w-4 h-4 px-1 rounded-full bg-white/30 text-[10px] flex items-center justify-center">{n}</span>
                {label}
              </Link>
            ))}
          </div>
        }
      >
        <h1 style={delay(3)} className="rise text-center text-[22px]">{greeting()}, {data.me.name.split(' ')[0]}</h1>
        <p style={delay(4)} className="rise text-center text-xs text-white/85 mt-1">
          {fresh.length} nieuwe vacatures · {unread ? `${unread} bericht wacht op antwoord` : 'je bent helemaal bij'}
        </p>

        <div style={delay(5)} className="rise mt-5 flex items-center gap-3">
          <div className="text-center">
            <p className="text-base leading-none"><CountUp value={`${average}%`} /></p>
            <p className="text-[9px] text-white/80 mt-1">Gemiddeld</p>
          </div>
          <div className="flex-1 relative h-9" aria-hidden>
            <div className="absolute top-2.5 inset-x-0 h-px bg-white/60" />
            {[40, 55, 70, 85, 100].map((n, i) => (
              <span key={n} className="absolute top-1.5 -translate-x-1/2 flex flex-col items-center text-[8px] text-white/70" style={{ left: `${i * 25}%` }}>
                <span className="w-px h-2 bg-white/60" />
                {n}
              </span>
            ))}
            <span className="absolute top-0 -translate-x-1/2 rounded-lg border border-white/80 bg-white/25 px-2 py-0.5 text-[10px] transition-all duration-1000" style={{ left: `${position}%` }}>{best}</span>
          </div>
          <div className="text-center">
            <p className="text-base leading-none"><CountUp value={`${best}%`} /></p>
            <p className="text-[9px] text-white/80 mt-1">Beste match</p>
          </div>
        </div>

        {/* Dot waveform shaped by the scores of the open vacancies */}
        <div style={delay(6)} className="rise mt-3 h-10 flex items-center justify-between" aria-hidden>
          {Array.from({ length: 44 }, (_, i) => {
            const score = fresh[i % Math.max(1, fresh.length)]?.score ?? 50
            const dots = 1 + Math.round((score / 100) * 8 * Math.abs(Math.sin((i + 1) * 0.55)))
            return (
              <span key={i} className="flex flex-col gap-[2px]">
                {Array.from({ length: dots }, (_, d) => <span key={d} className="w-[2.5px] h-[2.5px] rounded-full bg-white/80" />)}
              </span>
            )
          })}
        </div>
      </Wave>

      <Link href="/swipe" style={delay(8)} className="rise mx-auto mt-4 flex w-fit items-center gap-2 rounded-full bg-[#16110d] text-white px-7 py-3.5 font-medium shadow-lg active:scale-95 transition-transform">
        <Icon name="spark" className="w-4 h-4" fill /> Bekijk de video’s
      </Link>

      <section style={delay(9)} className="rise mt-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg">Jouw reacties</h2>
          <Link href="/matches" className="text-sm text-gray-500">Alles</Link>
        </div>
        {matches.length === 0 && <p className="text-sm text-gray-500">Tik op Interesse bij een video. Je hoort binnen 72 uur iets.</p>}
        <div className="flex gap-3 overflow-x-auto -mx-4 px-4 pb-2 snap-x">
          {matches.map(m => {
            const last = m.messages.map(x => x.created_at).sort().at(-1) ?? m.matched_at
            return (
              <Link key={m.id} href={`/job?id=${m.vacancies.id}`} className="relative w-44 h-32 shrink-0 snap-start overflow-hidden rounded-2xl">
                <Media src={cover(m.vacancies)} className="w-full h-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-b from-black/45 to-transparent" />
                <span className="absolute top-2 left-2 right-2 flex items-center gap-1.5 text-white text-[11px]">
                  <span className="w-5 h-5 shrink-0 rounded-full bg-white text-black flex items-center justify-center"><Icon name="play" className="w-2.5 h-2.5" fill /></span>
                  <span className="truncate">{m.vacancies.companies.name} · {ago(last)}</span>
                </span>
                <span className="absolute bottom-2 left-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium">
                  {m.status === 'pending' ? `⏱ ${timeLeft(m.respond_by)}` : m.accepted_at ? '✓ Match' : 'Niet verder'}
                </span>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
