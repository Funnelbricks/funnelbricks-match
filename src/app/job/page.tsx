'use client'

import Media from '@/components/Media'
import MatchScore from '@/components/MatchScore'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import Loading from '@/components/Loading'
import ScoreBreakdown from '@/components/ScoreBreakdown'
import Sheet from '@/components/Sheet'
import { WavePanel } from '@/components/Wave'
import CountUp from '@/components/CountUp'
import { timeLeft } from '@/lib/deadline'
import { slots } from '@/lib/followup'
import { cover } from '@/lib/photo'
import { matchDetail } from '@/lib/score'
import { useSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import { CONTRACT_LABEL, LEVEL_LABEL, REMOTE_LABEL, STAGES, ago, salaryText, type CandidateRow, type VacancyRow } from '@/lib/types'
import { usePrefs } from '@/lib/use-prefs'

interface Match {
  id: string
  accepted_at: string | null
  respond_by: string
  status: string
  matched_at: string
  messages: { created_at: string; content: string }[]
}

const ROUND = 'w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center'
const GLASS = 'flex-1 rounded-full border border-white/50 bg-white/15 py-3 flex flex-col items-center gap-1.5 text-[11px] active:scale-95 transition'

function Job() {
  const { callTimes } = usePrefs()
  const router = useRouter()
  const id = useSearchParams().get('id') ?? ''
  const session = useSession('candidate')
  const [data, setData] = useState<{ job: VacancyRow; me: CandidateRow; match: Match | null; saved: boolean; swiped: boolean } | null>(null)
  const [sheet, setSheet] = useState<'' | 'more' | 'meet' | 'apply'>('')
  const [answers, setAnswers] = useState<string[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!session?.candidateId) return
    const supabase = createClient()
    const [job, me, match, saved, swipe] = await Promise.all([
      supabase.from('vacancies').select('*, companies(name, description, website)').eq('id', id).single(),
      supabase.from('candidates').select('*').eq('id', session.candidateId).single(),
      supabase.from('matches').select('id, status, matched_at, accepted_at, respond_by, messages(created_at, content)').eq('candidate_id', session.candidateId).eq('vacancy_id', id).maybeSingle(),
      supabase.from('saved_vacancies').select('vacancy_id').eq('candidate_id', session.candidateId).eq('vacancy_id', id).maybeSingle(),
      supabase.from('swipes').select('vacancy_id').eq('candidate_id', session.candidateId).eq('vacancy_id', id).maybeSingle(),
    ])
    if (job.error || !job.data || me.error) return setError('Deze vacature is niet (meer) beschikbaar.')
    setData({ job: job.data as VacancyRow, me: me.data as CandidateRow, match: match.data as Match | null, saved: !!saved.data, swiped: !!swipe.data })
  }, [id, session])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch, state is set after await
    load()
  }, [load])

  if (!data || !session) return <Loading error={error} />

  const { job, saved } = data
  // Interest only becomes a match once the company says yes
  const match = data.match?.accepted_at ? data.match : null
  const waiting = data.match?.status === 'pending' ? data.match : null
  const company = job.companies?.name ?? 'Onbekend'
  const detail = matchDetail(data.me, job)

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await action
    setError(error?.message ?? '')
    setSheet('')
    await load()
    return !error
  }
  const send = (given: string[]) => run(createClient().from('swipes').insert({ candidate_id: session.candidateId, vacancy_id: id, direction: 'right', answers: given }))
  const apply = () => (job.questions?.length ? setSheet('apply') : send([]))
  const toggleSave = () => {
    const table = createClient().from('saved_vacancies')
    return run(saved ? table.delete().eq('candidate_id', session.candidateId).eq('vacancy_id', id) : table.insert({ candidate_id: session.candidateId, vacancy_id: id }))
  }
  async function propose(slot: string) {
    const ok = await run(createClient().from('messages').insert({ match_id: match!.id, sender_id: session!.userId, content: `Zullen we bellen op ${slot}?` }))
    if (ok) router.push(`/chat?id=${match!.id}`)
  }

  const columns = [
    ['Skills', detail.breakdown.skills],
    ['Ervaring', detail.breakdown.experience],
    ['Werkwijze', detail.breakdown.remote],
    ['Salaris', detail.breakdown.salary],
    ['Totaal', detail.score],
  ] as const
  const timeline = [
    ...(match
      ? [
          { at: match.matched_at, title: `Match met ${company}`, text: STAGES.find(s => s[0] === match.status)?.[1] ?? '' },
          ...match.messages.slice(-2).map(m => ({ at: m.created_at, title: 'Bericht', text: m.content })),
        ]
      : []),
    ...(data.match && !match
      ? [{ at: data.match.matched_at, title: waiting ? 'Interesse verstuurd' : 'Geen match', text: waiting ? `${company} antwoordt: ${timeLeft(waiting.respond_by)}` : `${company} gaat niet verder` }]
      : []),
    { at: job.created_at, title: 'Vacature geplaatst', text: `${job.location} · ${CONTRACT_LABEL[job.contract_type ?? 'vast']}` },
  ].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className="max-w-lg mx-auto px-4 pt-3 pb-8">
      <header className="flex items-center justify-between mb-4">
        <button onClick={() => router.back()} aria-label="Terug" className={ROUND}><Icon name="back" /></button>
        <h1 className="text-base">Vacature</h1>
        <button onClick={() => setSheet('more')} aria-label="Meer" className={ROUND}><Icon name="more" /></button>
      </header>

      <div className="rise relative overflow-hidden rounded-[24px] text-white">
        <Media src={cover(job)} className="absolute inset-0 w-full h-full object-cover" />
        <div className="relative flex justify-center items-start p-3 h-60">
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs text-green-600">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            {match ? 'Match' : 'Vacature'}
          </span>
          <MatchScore score={detail.score} size={164} className="mt-6" />
        </div>
        <WavePanel className="relative">
          <h2 className="text-center text-2xl leading-tight">{job.title}</h2>
          <p className="text-center text-xs text-white/85 mt-1">{company} · {REMOTE_LABEL[job.remote_type]} · {job.location}</p>
          <div className="mt-4 flex gap-2">
            {match ? (
              <Link href={`/chat?id=${match.id}`} className={GLASS}><Icon name="chat" fill /> Bericht</Link>
            ) : (
              <button onClick={toggleSave} aria-pressed={saved} className={GLASS}><Icon name="star" fill={saved} /> {saved ? 'Bewaard' : 'Bewaar'}</button>
            )}
            <button onClick={() => (match ? setSheet('meet') : setError('Toon eerst interesse, dan kun je een gesprek plannen.'))} className={GLASS}>
              <Icon name="calendar" /> Gesprek
            </button>
            {match ? (
              <Link href={`/followup?id=${match.id}`} className={`${GLASS} !bg-white text-[#16110d]`}><Icon name="send" fill className="w-5 h-5 text-green-500" /> Opvolgen</Link>
            ) : (
              <button onClick={apply} disabled={data.swiped} className={`${GLASS} !bg-white text-[#16110d] disabled:opacity-60`}>
                <Icon name="heart" fill className="w-5 h-5 text-green-500" /> {waiting ? 'Wacht op antwoord' : data.swiped ? 'Gereageerd' : 'Interesse'}
              </button>
            )}
          </div>
        </WavePanel>
      </div>

      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      {waiting && <p className="mt-3 rounded-3xl bg-purple-50 px-4 py-3 text-sm">⏱ {company} heeft {timeLeft(waiting.respond_by)} om te antwoorden. Je naam en CV zien ze pas na een ja.</p>}

      <section className="rise card mt-4 p-4 flex items-end justify-between gap-3" style={{ '--step': 2 } as React.CSSProperties}>
        <div>
          <h2 className="text-[10px] uppercase tracking-widest text-gray-500">Matchscore</h2>
          <p className="mt-2 text-4xl font-light"><CountUp value={detail.score} /><span className="text-sm text-gray-400"> /100</span></p>
        </div>
        <div className="flex gap-3" role="img" aria-label={columns.map(([l, v]) => `${l} ${v}%`).join(', ')}>
          {columns.map(([label, value], i) => (
            <span key={label} className="flex flex-col items-center gap-1">
              {[4, 3, 2, 1, 0].map(dot => (
                <span key={dot} className={`w-1.5 h-1.5 rounded-full ${dot < Math.round(value / 20) ? (i === columns.length - 1 ? 'bg-green-500' : 'bg-[#16110d]') : 'bg-gray-200'}`} />
              ))}
              <span className="text-[9px] text-gray-500">{label.slice(0, 3)}</span>
            </span>
          ))}
        </div>
      </section>

      <div className="mt-5 flex justify-between items-center">
        <h2 className="text-lg">Tijdlijn</h2>
        <button onClick={() => setSheet('more')} className="text-sm text-gray-500">Alle details</button>
      </div>
      <ul className="mt-2 space-y-2">
        {timeline.map((item, i) => (
          <li key={item.at + item.title} className="rise card !rounded-2xl p-3 flex items-center gap-3" style={{ '--step': 3 + i } as React.CSSProperties}>
            <span className="w-9 h-9 shrink-0 rounded-xl bg-green-500 text-white flex items-center justify-center"><Icon name={i === 0 && match ? 'chat' : 'case'} className="w-4 h-4" /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm truncate">{item.title}</span>
              <span className="block text-xs text-gray-500 truncate">{item.text}</span>
            </span>
            <span className="text-[11px] text-gray-400 whitespace-nowrap">{ago(item.at)}</span>
          </li>
        ))}
      </ul>

      {sheet === 'more' && (
        <Sheet title={job.title} onClose={() => setSheet('')}>
          <p className="text-gray-500">{salaryText(job.salary_min, job.salary_max)} · {LEVEL_LABEL[job.experience_level]} · {CONTRACT_LABEL[job.contract_type ?? 'vast']}</p>
          <p className="whitespace-pre-line leading-relaxed text-gray-600">{job.description}</p>
          <ScoreBreakdown detail={detail} />
          {job.companies?.description && <p className="text-gray-600"><b>{company}.</b> {job.companies.description}</p>}
          <button onClick={toggleSave} className="w-full rounded-full bg-gray-100 py-3 font-medium">{saved ? '★ Bewaard' : '☆ Bewaar vacature'}</button>
        </Sheet>
      )}
      {sheet === 'apply' && (
        <Sheet title="Nog even dit" onClose={() => setSheet('')}>
          <form onSubmit={e => { e.preventDefault(); if (answers.filter(a => a.trim()).length === job.questions!.length) send(answers.map(a => a.trim())) }} className="space-y-4">
            {job.questions!.map((q, i) => (
              <label key={q} className="block text-sm font-medium">
                {q}
                <textarea required maxLength={300} value={answers[i] ?? ''} onChange={e => setAnswers(job.questions!.map((_, n) => (n === i ? e.target.value : (answers[n] ?? ''))))} className="mt-1.5 h-20 w-full rounded-3xl border p-4 font-normal" />
              </label>
            ))}
            <button className="w-full rounded-full bg-black py-3.5 font-medium text-white">Verstuur interesse</button>
          </form>
        </Sheet>
      )}
      {sheet === 'meet' && (
        <Sheet title="Gesprek voorstellen" onClose={() => setSheet('')}>
          <p className="text-gray-500">Kies een moment. {company} krijgt het als bericht.</p>
          {slots(callTimes).map(slot => (
            <button key={slot} onClick={() => propose(slot)} className="card w-full !rounded-full p-4 text-left first-letter:uppercase">{slot}</button>
          ))}
        </Sheet>
      )}
    </div>
  )
}

export default function JobPage() {
  return (
    <Suspense>
      <Job />
    </Suspense>
  )
}
