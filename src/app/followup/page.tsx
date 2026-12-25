'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import Loading from '@/components/Loading'
import { TONES, followUp, slots, type Tone } from '@/lib/followup'
import { useSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import { salaryText, type CandidateRow, type VacancyRow } from '@/lib/types'
import { usePrefs } from '@/lib/use-prefs'

const ROUND = 'w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center'
const delay = (step: number) => ({ '--step': step }) as React.CSSProperties

function FollowUpScreen() {
  const { callTimes } = usePrefs()
  const router = useRouter()
  const id = useSearchParams().get('id') ?? ''
  const session = useSession('candidate')
  const [data, setData] = useState<{ me: CandidateRow; job: VacancyRow } | null>(null)
  const [tone, setTone] = useState<Tone>('Warm')
  const [variant, setVariant] = useState(0)
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const draft = (d: { me: CandidateRow; job: VacancyRow }, t: Tone, v: number) =>
    followUp({ me: d.me.name, company: d.job.companies?.name ?? 'jullie', title: d.job.title, skills: (d.job.skills ?? []).filter(s => (d.me.skills ?? []).some(x => x.toLowerCase() === s.toLowerCase())) }, t, v)

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, match] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('matches').select('id, vacancies(*, companies(name))').eq('id', id).eq('candidate_id', candidateId).maybeSingle(),
      ])
      if (me.error || !match.data) return setError('Deze match bestaat niet of is niet van jou.')
      const loaded = { me: me.data as CandidateRow, job: (match.data as unknown as { vacancies: VacancyRow }).vacancies }
      setData(loaded)
      setBody(draft(loaded, 'Warm', 0).body)
    }
    load(session.candidateId)
  }, [id, session])

  if (!data || !session) return <Loading error={error} />

  const company = data.job.companies?.name ?? 'bedrijf'
  const { subject } = draft(data, tone, variant)
  const pick = (t: Tone, v: number) => {
    setTone(t)
    setVariant(v)
    setBody(draft(data, t, v).body)
  }
  const facts = [
    [data.job.title, `Ik heb interesse in de rol ${data.job.title}.`],
    [salaryText(data.job.salary_min, data.job.salary_max), `Het salaris van ${salaryText(data.job.salary_min, data.job.salary_max)} past bij wat ik zoek.`],
    [slots(callTimes)[0].split(' om ')[0].split(' ').slice(0, 2).join(' '), `Ik kan ${slots(callTimes)[0]}.`],
  ]

  async function send() {
    setSending(true)
    const { error } = await createClient().from('messages').insert({ match_id: id, sender_id: session!.userId, content: `${subject}\n\n${body}` })
    if (error) {
      setError(error.message)
      setSending(false)
    } else router.push(`/chat?id=${id}`)
  }

  return (
    <div className="max-w-lg mx-auto min-h-dvh flex flex-col px-4 pt-3 pb-5 gap-3">
      <header className="flex items-center justify-between">
        <button onClick={() => router.back()} aria-label="Terug" className={ROUND}><Icon name="back" /></button>
        <h1 className="text-base">Opvolgen</h1>
        <button onClick={() => router.push(`/job?id=${data.job.id}`)} aria-label="Vacature bekijken" className={ROUND}><Icon name="more" /></button>
      </header>

      <div className="rise card !rounded-2xl p-3 flex items-center gap-3">
        <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] text-white flex items-center justify-center">{company[0]}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-[9px] uppercase tracking-widest text-gray-500">Aan</span>
          <span className="block text-sm truncate">{company}</span>
        </span>
        <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-[11px]">via Workstr-chat</span>
      </div>

      <div style={delay(1)} className="rise rounded-[20px] p-3 text-white bg-[radial-gradient(130%_100%_at_10%_0%,#ffc2a8_0%,#ff7a52_40%,#ff5a33_100%)]">
        <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-white/85"><Icon name="spark" className="w-3 h-3" fill /> Voorstel van Workstr</p>
        <p className="mt-1.5 text-sm leading-snug">Op basis van je match: {data.job.title} bij {company}</p>
        <div className="mt-3 flex rounded-xl bg-white/15 p-1" role="group" aria-label="Toon">
          {TONES.map(t => (
            <button key={t} onClick={() => pick(t, 0)} aria-pressed={tone === t} className={`flex-1 rounded-full py-2 text-xs transition-all duration-300 ${tone === t ? 'bg-white text-[#16110d] shadow' : ''}`}>{t}</button>
          ))}
        </div>
      </div>

      <div key={`${tone}-${variant}`} className="rise card p-4 flex-1 flex flex-col">
        <p className="text-[9px] uppercase tracking-widest text-gray-500">Onderwerp</p>
        <p className="mt-1 pb-3 border-b text-[15px]">{subject}</p>
        <textarea value={body} onChange={e => setBody(e.target.value)} aria-label="Bericht" maxLength={3800} className="flex-1 min-h-40 w-full resize-none py-3 text-sm leading-relaxed focus:outline-none" />
        <p className="border-t pt-3 text-[9px] uppercase tracking-widest text-gray-500">Uit jullie match · tik om toe te voegen</p>
        <div className="mt-2 flex gap-2">
          {facts.map(([label, sentence]) => (
            <button key={label} onClick={() => setBody(b => (b.includes(sentence) ? b : `${b}\n\n${sentence}`))} className="flex-1 min-w-0 truncate rounded-full bg-gray-100 px-2 py-2.5 text-xs">{label}</button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}

      <div className="flex gap-2">
        <button onClick={() => pick(tone, variant + 1)} className="rounded-full bg-white shadow-sm px-6 py-3.5 font-medium active:scale-95 transition">Herschrijf</button>
        <button onClick={send} disabled={sending || !body.trim()} className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#16110d] text-white py-3.5 font-medium active:scale-95 transition disabled:opacity-60">
          <Icon name="send" className="w-4 h-4" fill /> {sending ? 'Bezig...' : `Verstuur naar ${company}`}
        </button>
      </div>
    </div>
  )
}

export default function FollowUpPage() {
  return (
    <Suspense>
      <FollowUpScreen />
    </Suspense>
  )
}
