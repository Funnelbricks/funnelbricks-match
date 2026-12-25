'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { SearchField, Segmented } from '@/components/Filters'
import Icon, { type IconName } from '@/components/Icon'
import Loading from '@/components/Loading'
import MatchScore from '@/components/MatchScore'
import Reel from '@/components/Reel'
import ScoreBreakdown from '@/components/ScoreBreakdown'
import Sheet from '@/components/Sheet'
import { responseLabel } from '@/lib/deadline'
import { photo } from '@/lib/photo'
import { matchDetail } from '@/lib/score'
import { useSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import { CONTRACT_LABEL, LEVEL_LABEL, REMOTE_LABEL, salaryText, type CandidateRow, type VacancyRow } from '@/lib/types'

type Job = VacancyRow & { company: string; detail: ReturnType<typeof matchDetail> }
type Tab = 'feed' | 'following' | 'saved'
type Stats = Record<string, { on_time: number; total: number }>

const NO_FILTERS = { q: '', remote: '', level: '', salary: 0, score: 0 }
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** One round action in the rail on the right side of the video. */
function Rail({ text, label, icon, onClick, main, filled, pressed, off }: { text: string; label: string; icon: IconName; onClick: () => void; main?: boolean; filled?: boolean; pressed?: boolean; off?: boolean }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      <button type="button" onClick={onClick} disabled={off} aria-label={label} aria-pressed={pressed} className={`${main ? 'w-14 h-14 bg-green-500' : 'w-11 h-11 bg-black/45'} rounded-full backdrop-blur flex items-center justify-center shadow-lg transition-transform active:scale-90 disabled:opacity-60`}>
        <Icon name={icon} fill={filled} className="w-6 h-6" />
      </button>
      <span aria-hidden>{text}</span>
    </span>
  )
}

export default function FeedPage() {
  const session = useSession('candidate')
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [done, setDone] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string[]>([])
  const [follows, setFollows] = useState<string[]>([])
  const [stats, setStats] = useState<Stats>({})
  const [tab, setTab] = useState<Tab>('feed')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [sheet, setSheet] = useState<'' | 'filters' | 'info' | 'apply'>('')
  const [open, setOpen] = useState<Job | null>(null)
  const [answers, setAnswers] = useState<string[]>([])
  const [active, setActive] = useState('')
  const [muted, setMuted] = useState(true)
  const [toast, setToast] = useState<{ text: string; undo?: string } | null>(null)
  const [report, setReport] = useState('')
  const [error, setError] = useState('')
  // What was already answered when the feed opened; answers given now stay on screen
  const [before, setBefore] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, vacancies, swipes, stars, followed, response] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('vacancies').select('*, companies(name, description, website)').eq('status', 'active'),
        supabase.from('swipes').select('vacancy_id, direction').eq('candidate_id', candidateId),
        supabase.from('saved_vacancies').select('vacancy_id').eq('candidate_id', candidateId),
        supabase.from('follows').select('company_id').eq('candidate_id', candidateId),
        supabase.rpc('response_stats'),
      ])
      const failed = me.error || vacancies.error || swipes.error || stars.error || followed.error || response.error
      if (failed) return setError(failed.message)
      const answered = Object.fromEntries((swipes.data as { vacancy_id: string; direction: string }[]).map(s => [s.vacancy_id, s.direction]))
      setDone(answered)
      setBefore(new Set(Object.keys(answered)))
      setSaved((stars.data as { vacancy_id: string }[]).map(s => s.vacancy_id))
      setFollows((followed.data as { company_id: string }[]).map(f => f.company_id))
      setStats(Object.fromEntries((response.data as ({ company_id: string } & Stats[string])[]).map(s => [s.company_id, s])))
      setJobs(
        (vacancies.data as VacancyRow[])
          .map(v => ({ ...v, company: v.companies?.name ?? 'Onbekend', detail: matchDetail(me.data as CandidateRow, v) }))
          .sort((a, b) => b.detail.score - a.detail.score),
      )
    }
    load(session.candidateId)
  }, [session])

  const feed = useMemo(
    () =>
      (jobs ?? []).filter(
        j =>
          !before.has(j.id) &&
          done[j.id] !== 'left' &&
          (tab !== 'following' || follows.includes(j.company_id)) &&
          (!filters.q || `${j.title} ${j.company} ${j.location} ${(j.skills ?? []).join(' ')}`.toLowerCase().includes(filters.q.toLowerCase())) &&
          (!filters.remote || j.remote_type === filters.remote) &&
          (!filters.level || j.experience_level === filters.level) &&
          (!filters.salary || (j.salary_max ?? j.salary_min ?? 0) >= filters.salary) &&
          j.detail.score >= filters.score,
      ),
    [jobs, before, done, tab, follows, filters],
  )

  // The card that fills the screen is the one that plays
  const keys = feed.map(j => j.id).join()
  useEffect(() => {
    const watch = new IntersectionObserver(entries => entries.forEach(e => e.isIntersecting && setActive((e.target as HTMLElement).dataset.id!)), { threshold: 0.6 })
    document.querySelectorAll('[data-id]').forEach(el => watch.observe(el))
    return () => watch.disconnect()
  }, [keys, tab])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const activeFilters = [filters.q, filters.remote, filters.level, filters.salary, filters.score].filter(Boolean).length
  const current = feed.findIndex(j => j.id === active)
  const near = (i: number) => Math.abs(i - Math.max(0, current)) <= 1

  const check = ({ error }: { error: { message: string } | null }) => {
    setError(error?.message ?? '')
    return !error
  }

  async function respond(job: Job, direction: 'left' | 'right', given: string[] = []) {
    if (!session?.candidateId) return
    const ok = check(await createClient().from('swipes').insert({ candidate_id: session.candidateId, vacancy_id: job.id, direction, answers: given }))
    if (!ok) return
    setDone(prev => ({ ...prev, [job.id]: direction }))
    setSheet('')
    setToast(direction === 'right' ? { text: `Verstuurd. ${job.company} antwoordt binnen 72 uur.` } : { text: 'Verborgen uit je feed', undo: job.id })
  }

  function interested(job: Job) {
    if (!job.questions?.length) return respond(job, 'right')
    setOpen(job)
    setAnswers(job.questions.map(() => ''))
    setSheet('apply')
  }

  async function undo(id: string) {
    if (!check(await createClient().from('swipes').delete().eq('candidate_id', session!.candidateId).eq('vacancy_id', id))) return
    setDone(prev => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id)))
    setToast(null)
  }

  async function toggle(list: 'saved_vacancies' | 'follows', column: 'vacancy_id' | 'company_id', id: string) {
    if (!session?.candidateId) return
    const [values, set] = list === 'follows' ? [follows, setFollows] : [saved, setSaved]
    const has = values.includes(id)
    const table = createClient().from(list)
    const result = has ? await table.delete().eq('candidate_id', session.candidateId).eq(column, id) : await table.insert({ candidate_id: session.candidateId, [column]: id })
    if (check(result)) set(has ? values.filter(v => v !== id) : [...values, id])
  }

  async function share(job: Job) {
    const url = `${window.location.origin}${BASE}/job/?id=${job.id}`
    try {
      if (navigator.share) await navigator.share({ title: `${job.title} bij ${job.company}`, url })
      else {
        await navigator.clipboard.writeText(url)
        setToast({ text: 'Link gekopieerd' })
      }
    } catch {
      // closed the share menu
    }
  }

  async function sendReport(e: React.FormEvent) {
    e.preventDefault()
    if (!check(await createClient().from('reports').insert({ vacancy_id: open!.id, reason: report.trim() }))) return
    setReport('')
    setSheet('')
    setToast({ text: 'Bedankt, we kijken ernaar' })
  }

  const empty = tab === 'following' ? 'Volg bedrijven om hun nieuwe video’s hier te zien.' : activeFilters ? 'Niets binnen je filters.' : 'Je hebt alles gezien. Nieuwe video’s komen eraan.'

  return (
    <div className="relative h-dvh max-w-lg mx-auto overflow-hidden bg-[#16110d] text-white">
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-8">
        <div className="text-gray-900">
          <Segmented label="Feed" value={tab} onChange={setTab} options={[['feed', 'Voor jou'], ['following', 'Volgend'], ['saved', 'Bewaard', saved.length]]} />
        </div>
        <button onClick={() => setSheet('filters')} aria-label="Zoeken en filteren" className={`ml-auto w-10 h-10 shrink-0 rounded-full backdrop-blur flex items-center justify-center ${activeFilters ? 'bg-green-500' : 'bg-black/45'}`}>
          <Icon name="search" />
        </button>
      </div>

      {error && <p className="absolute inset-x-3 top-20 z-30 rounded-2xl bg-red-600 px-4 py-2 text-sm" role="alert">{error}</p>}

      {!jobs ? (
        <div className="h-full flex items-center justify-center">{!error && <Loading />}</div>
      ) : tab === 'saved' ? (
        <div className="h-full overflow-y-auto bg-white px-4 pt-24 pb-28 text-gray-900 space-y-3">
          {saved.length === 0 && <p className="text-center text-gray-500 py-10">Tik op Bewaar bij een video om hem hier terug te vinden.</p>}
          {jobs.filter(j => saved.includes(j.id)).map(job => (
            <Link key={job.id} href={`/job?id=${job.id}`} className="card flex gap-3 p-4">
              <span className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-[#f6a08f] to-[#8f78e0] text-white font-bold flex items-center justify-center">{job.company[0]}</span>
              <span className="flex-1 min-w-0">
                <span className="block truncate font-semibold">{job.title}</span>
                <span className="block truncate text-sm text-gray-500">{job.company} · {job.location}</span>
                <span className="block text-sm font-medium">{salaryText(job.salary_min, job.salary_max)}</span>
              </span>
              <span className="font-bold text-green-600">{job.detail.score}%</span>
            </Link>
          ))}
        </div>
      ) : feed.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center gap-4 px-8 text-center">
          <Icon name="spark" className="w-12 h-12 text-green-500" fill />
          <p className="text-lg">{empty}</p>
          {activeFilters > 0 && <button onClick={() => setFilters(NO_FILTERS)} className="rounded-full bg-white px-6 py-3 font-medium text-gray-900">Filters wissen</button>}
          <Link href="/matches" className="underline">Bekijk je matches</Link>
        </div>
      ) : (
        <div className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none]" tabIndex={0} aria-label="Vacaturefeed, scroll voor de volgende">
          {feed.map((job, i) => {
            const on = job.id === active
            const sent = done[job.id] === 'right'
            return (
              <article key={job.id} data-id={job.id} className="relative h-full snap-start snap-always overflow-hidden">
                {near(i) && <Reel media={job.media?.length ? job.media : [photo(job.id)]} active={on && !sheet} muted={muted} onMuted={setMuted} />}
                {/* The first thing you read: the company's opening line */}
                {on && job.hook && (
                  <p className="burst pointer-events-none absolute inset-x-5 top-[30%] text-center text-[28px] font-bold leading-tight [text-shadow:0_2px_16px_rgb(0_0_0/0.75)]" style={{ animationDelay: '0.3s' }}>
                    {job.hook}
                  </p>
                )}
                {on && <MatchScore score={job.detail.score} size={76} className="pointer-events-none absolute left-3 top-24" />}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 pb-24">
                  <div className="min-w-0 flex-1 space-y-1.5 [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">
                    <div className="pointer-events-auto flex items-center gap-2 font-semibold">
                      <span className="w-9 h-9 shrink-0 rounded-full border-2 border-white bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] flex items-center justify-center">{job.company[0]}</span>
                      <span className="truncate">{job.company}</span>
                      <button onClick={() => toggle('follows', 'company_id', job.company_id)} aria-pressed={follows.includes(job.company_id)} className="shrink-0 rounded-full border border-white/70 px-3 py-1 text-xs">
                        {follows.includes(job.company_id) ? 'Volgt' : 'Volg'}
                      </button>
                    </div>
                    <h2 className="text-xl font-semibold leading-tight">{job.title}</h2>
                    <p className="text-base font-bold">{salaryText(job.salary_min, job.salary_max)}</p>
                    <p className="text-sm text-white/90">
                      {job.location || 'Onbekend'}
                      {job.detail.distance !== null && job.remote_type !== 'remote' && ` (${job.detail.distance} km)`} · {REMOTE_LABEL[job.remote_type]} · {LEVEL_LABEL[job.experience_level]}
                    </p>
                    <p className="inline-block rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium backdrop-blur">⏱ {responseLabel(stats[job.company_id])}</p>
                    {job.detail.blockers[0] && <p className="text-xs font-medium text-[#ffd0a8]">Let op: {job.detail.blockers[0]}</p>}
                  </div>

                  <div className="pointer-events-auto flex flex-col items-center gap-2 text-[11px]">
                    <Rail text={sent ? 'Verstuurd' : 'Interesse'} label="Interesse tonen" icon="heart" filled main off={sent} pressed={sent} onClick={() => interested(job)} />
                    <Rail text="Bewaar" label="Bewaren" icon="star" filled={saved.includes(job.id)} pressed={saved.includes(job.id)} onClick={() => toggle('saved_vacancies', 'vacancy_id', job.id)} />
                    <Rail text="Info" label="Alle informatie" icon="info" onClick={() => { setOpen(job); setSheet('info') }} />
                    <Rail text="Deel" label="Delen" icon="share" onClick={() => share(job)} />
                    <Rail text="Niet" label="Niet voor mij" icon="cross" off={sent} onClick={() => respond(job, 'left')} />
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {toast && (
        <div className="rise absolute inset-x-4 bottom-24 z-30 flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm text-gray-900 shadow-2xl" role="status">
          <span className="flex-1">{toast.text}</span>
          {toast.undo && <button onClick={() => undo(toast.undo!)} className="font-semibold underline">Terugzetten</button>}
        </div>
      )}

      {sheet === 'apply' && open && (
        <Sheet title={`Interesse in ${open.title}`} onClose={() => setSheet('')}>
          <form
            onSubmit={e => {
              e.preventDefault()
              if (answers.every(a => a.trim())) respond(open, 'right', answers.map(a => a.trim()))
            }}
            className="space-y-4 text-gray-900"
          >
            <p className="text-sm text-gray-500">{open.company} wil eerst dit weten. Je naam en CV zien ze pas na hun ja.</p>
            {open.questions!.map((q, i) => (
              <label key={q} className="block text-sm font-medium">
                {q}
                <textarea required maxLength={300} value={answers[i] ?? ''} onChange={e => setAnswers(answers.map((a, n) => (n === i ? e.target.value : a)))} className="mt-1.5 h-20 w-full rounded-3xl border p-4 font-normal" />
              </label>
            ))}
            <button className="w-full rounded-full bg-black py-3.5 font-medium text-white">Verstuur interesse</button>
          </form>
        </Sheet>
      )}

      {sheet === 'info' && open && (
        <Sheet title={open.title} onClose={() => setSheet('')}>
          <div className="space-y-4 text-gray-900">
            <div>
              <p className="text-lg text-gray-600">{open.company}</p>
              <p className="text-gray-500">{open.location} · {REMOTE_LABEL[open.remote_type]} · {LEVEL_LABEL[open.experience_level]} · {CONTRACT_LABEL[open.contract_type ?? 'vast']}</p>
              <p className="text-xl font-semibold mt-2">{salaryText(open.salary_min, open.salary_max)}</p>
            </div>
            <MatchScore score={open.detail.score} />
            <ScoreBreakdown detail={open.detail} />
            <p className="text-gray-600 whitespace-pre-line leading-relaxed">{open.description}</p>
            {open.companies?.description && <p className="text-gray-600"><b>{open.company}.</b> {open.companies.description}</p>}
            {/^https?:\/\//.test(open.companies?.website ?? '') && <a href={open.companies!.website!} target="_blank" rel="noreferrer" className="text-green-600 text-sm">Website →</a>}
            <form onSubmit={sendReport} className="border-t pt-4 space-y-2">
              <label className="block text-sm text-gray-500">
                Klopt er iets niet? Meld deze vacature
                <input value={report} onChange={e => setReport(e.target.value)} required minLength={3} maxLength={500} placeholder="Wat is er mis?" className="mt-1 w-full rounded-full border px-4 py-2" />
              </label>
              <button className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium">Melden</button>
            </form>
          </div>
        </Sheet>
      )}

      {sheet === 'filters' && (
        <Sheet title="Zoeken en filteren" onClose={() => setSheet('')}>
          <div className="space-y-4 text-gray-900">
            <SearchField value={filters.q} onChange={q => setFilters({ ...filters, q })} placeholder="Functie, bedrijf, plaats of skill" />
            {(
              [
                ['Werkwijze', 'remote', [['', 'Alles'], ['remote', 'Remote'], ['hybrid', 'Hybride'], ['onsite', 'Locatie']]],
                ['Ervaring', 'level', [['', 'Alles'], ['junior', 'Junior'], ['medior', 'Medior'], ['senior', 'Senior']]],
                ['Salaris per maand', 'salary', [[0, 'Alles'], [3000, '€3.000+'], [4000, '€4.000+'], [5000, '€5.000+']]],
                ['Match score', 'score', [[0, 'Alles'], [50, '50%+'], [70, '70%+'], [90, '90%+']]],
              ] as const
            ).map(([title, key, options]) => (
              <div key={key}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</h3>
                <Segmented<string | number> label={title} value={filters[key]} onChange={value => setFilters({ ...filters, [key]: value })} options={options} className="w-full" />
              </div>
            ))}
            <div className="flex gap-3 border-t pt-4">
              <button onClick={() => setFilters(NO_FILTERS)} className="rounded-full px-6 py-3 font-medium underline">Wissen</button>
              <button onClick={() => setSheet('')} className="flex-1 py-3 rounded-full bg-black text-white font-medium">Toon {feed.length} {feed.length === 1 ? 'vacature' : 'vacatures'}</button>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  )
}
