'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import Avatar from '@/components/Avatar'
import CountUp from '@/components/CountUp'
import DashboardShell from '@/components/DashboardShell'
import Icon from '@/components/Icon'
import ScoreBreakdown from '@/components/ScoreBreakdown'
import { useCompany, type Applicant } from '@/lib/company'
import { openCv } from '@/lib/cv'
import { slots } from '@/lib/followup'
import { createClient } from '@/lib/supabase/client'
import { LEVEL_LABEL, REMOTE_LABEL, STAGES, STAGE_DOT, ago, salaryText } from '@/lib/types'
import { usePrefs } from '@/lib/use-prefs'

const web = (url: string | null) => /^https?:\/\//.test(url ?? '')

interface Props {
  a: Applicant
  userId: string
  onStage: (status: string) => void
  onNote: (note: string) => Promise<boolean>
  onSent: () => void
}

function Detail({ a, userId, onStage, onNote, onSent }: Props) {
  const c = a.candidate
  const { callTimes } = usePrefs()
  const [note, setNote] = useState(a.note)
  const [saved, setSaved] = useState(false)
  const [sent, setSent] = useState('')
  const [error, setError] = useState('')

  async function propose(slot: string) {
    const { error } = await createClient().from('messages').insert({ match_id: a.id, sender_id: userId, content: `Hoi ${c.name.split(' ')[0]}, zullen we bellen op ${slot}?` })
    if (error) return setError(error.message)
    setSent(slot)
    onSent()
  }

  const facts = [
    ['Woonplaats', c.location || '-'],
    ['Ervaring', LEVEL_LABEL[c.experience_level]],
    ['Werkwijze', REMOTE_LABEL[c.remote_preference]],
    ['Salariswens', salaryText(c.salary_min, c.salary_max)],
  ]
  const history = [
    { at: a.matched_at, label: `Match op ${a.vacancy.title}` },
    { at: a.stamps.shortlisted_at, label: 'Op de shortlist' },
    { at: a.stamps.interviewed_at, label: 'In gesprek' },
    { at: a.stamps.offered_at, label: 'Aanbod gedaan' },
    { at: a.stamps.hired_at, label: 'Aangenomen' },
    ...a.messages.map(m => ({ at: m.created_at, label: `${m.sender_id === c.user_id ? c.name.split(' ')[0] : 'Jij'}: ${m.content}` })),
  ]
    .filter((h): h is { at: string; label: string } => !!h.at)
    .sort((x, y) => y.at.localeCompare(x.at))
  const current = STAGES.findIndex(s => s[0] === a.status)

  return (
    <div className="max-w-6xl">
      <header className="rise flex flex-wrap items-center gap-5 rounded-[24px] p-6 text-white bg-[linear-gradient(110deg,#ff8b66_0%,#ff5a33_45%,#8d81f3_100%)]">
        <span className="rounded-full bg-white p-1">
          <Avatar name={c.name} score={a.detail.score} size="w-20 h-20" />
        </span>
        <div className="flex-1 min-w-52">
          <h2 className="text-3xl font-semibold">{c.name}</h2>
          <p className="text-sm text-white/90">{a.vacancy.title} · {c.location} · match {ago(a.matched_at)} geleden</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-light"><CountUp value={`${a.detail.score}%`} /></p>
          <p className="text-xs text-white/90">match</p>
        </div>
        <Link href={`/chat?id=${a.id}`} className="flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-medium text-gray-900 shadow-lg">
          <Icon name="chat" className="w-4 h-4" /> Stuur bericht
        </Link>
      </header>

      <div className="card mt-4 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Fase</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fase">
          {STAGES.map(([value, label], i) => (
            <button
              key={value}
              onClick={() => onStage(value)}
              aria-pressed={a.status === value}
              className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-3 text-sm font-medium transition-all active:scale-95 ${a.status === value ? 'bg-[#16110d] text-white shadow-lg' : i < current && value !== 'rejected' && a.status !== 'rejected' ? 'bg-gray-100' : 'border bg-white text-gray-600'}`}
            >
              <span className={`w-2 h-2 rounded-full ${STAGE_DOT[value]}`} /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start">
        <div className="space-y-4">
          <section className="card p-6">
            <h3 className="text-lg font-semibold mb-3">Profiel</h3>
            <p className="text-gray-600 whitespace-pre-line leading-relaxed">{c.summary || 'Nog geen tekst ingevuld.'}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              {facts.map(([label, value]) => (
                <div key={label} className="rounded-3xl bg-gray-100 px-4 py-3">
                  <dt className="text-xs text-gray-500">{label}</dt>
                  <dd className="text-sm font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {c.cv_url && <button onClick={() => openCv(c.cv_url!)} className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white">CV openen</button>}
              {/* Candidate-supplied URL: only http(s), never javascript: */}
              {web(c.linkedin_url) && <a href={c.linkedin_url!} target="_blank" rel="noreferrer" className="rounded-full bg-gray-100 px-5 py-2.5 text-sm font-medium">LinkedIn</a>}
              {!c.cv_url && !web(c.linkedin_url) && <p className="text-sm text-gray-400">Nog geen CV of LinkedIn toegevoegd.</p>}
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-semibold mb-3">Waarom deze match</h3>
            <ScoreBreakdown detail={a.detail} accent="bg-purple-600" />
            <ul className="mt-4 list-disc pl-5 text-sm text-gray-600">
              {a.detail.explanation.map(line => <li key={line}>{line}</li>)}
            </ul>
          </section>
        </div>

        <div className="space-y-4">
          <section className="card p-5">
            <h3 className="font-semibold">Gesprek voorstellen</h3>
            <p className="text-sm text-gray-500 mb-3">Wordt als bericht verstuurd.</p>
            <div className="space-y-2">
              {slots(callTimes).map(slot => (
                <button key={slot} onClick={() => propose(slot)} disabled={sent === slot} className="flex w-full items-center gap-3 rounded-full border px-4 py-2.5 text-left text-sm hover:border-black disabled:bg-gray-100">
                  <Icon name="calendar" className="w-4 h-4 shrink-0" />
                  <span className="first-letter:uppercase">{sent === slot ? `Verstuurd: ${slot}` : slot}</span>
                </button>
              ))}
            </div>
            {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
          </section>

          <section className="card p-5">
            <label htmlFor="note" className="font-semibold">Notitie <span className="font-normal text-sm text-gray-500">(alleen voor je team)</span></label>
            <textarea id="note" value={note} onChange={e => { setNote(e.target.value); setSaved(false) }} placeholder="Wat viel op?" className="mt-2 h-28 w-full rounded-3xl border p-4 text-sm focus:outline-none focus:border-black" />
            <button onClick={async () => setSaved(await onNote(note))} disabled={note === a.note && !saved} className="mt-2 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40">
              {saved ? 'Opgeslagen ✓' : 'Notitie opslaan'}
            </button>
          </section>

          <section className="card p-5">
            <h3 className="font-semibold mb-3">Tijdlijn</h3>
            <ol className="space-y-3">
              {history.map(h => (
                <li key={h.at + h.label} className="flex gap-3 text-sm">
                  <span className="mt-1.5 w-2 h-2 shrink-0 rounded-full bg-green-500" />
                  <span className="min-w-0 flex-1 line-clamp-2">{h.label}</span>
                  <span className="shrink-0 text-xs text-gray-400">{ago(h.at)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

function CandidateView() {
  const id = useSearchParams().get('id')
  const { data, error, update, saveNote, reload, userId } = useCompany()
  const a = data?.applicants.find(x => x.id === id)

  return (
    <DashboardShell
      title="Kandidaat"
      subtitle="Alles bekijken en direct aanpassen"
      company={data?.company.name}
      error={error}
      actions={<Link href="/dashboard/candidates" className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium shadow-sm"><Icon name="back" className="w-4 h-4" /> Alle kandidaten</Link>}
    >
      {!data ? (
        <p className="text-gray-500">Laden...</p>
      ) : a ? (
        <Detail key={a.id} a={a} userId={userId} onStage={status => update('matches', a.id, { status })} onNote={note => saveNote(a.id, note)} onSent={reload} />
      ) : (
        <p className="text-gray-500">Deze kandidaat bestaat niet (meer).</p>
      )}
    </DashboardShell>
  )
}

export default function CandidateViewPage() {
  return (
    <Suspense>
      <CandidateView />
    </Suspense>
  )
}
