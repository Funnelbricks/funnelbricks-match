'use client'

import MatchScore from '@/components/MatchScore'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '@/components/CountUp'
import { ActiveFilters, SearchField, Segmented } from '@/components/Filters'
import Icon, { type IconName } from '@/components/Icon'
import Loading from '@/components/Loading'
import Logo from '@/components/Logo'
import ScoreBreakdown from '@/components/ScoreBreakdown'
import Sheet from '@/components/Sheet'
import Reel from '@/components/Reel'
import { photo } from '@/lib/photo'
import { matchDetail } from '@/lib/score'
import { useSession } from '@/lib/session'
import { streak } from '@/lib/streak'
import { createClient } from '@/lib/supabase/client'
import { CONTRACT_LABEL, LEVEL_LABEL, REMOTE_LABEL, ago, salaryText, type CandidateRow, type VacancyRow } from '@/lib/types'

type Job = VacancyRow & { company: string; detail: ReturnType<typeof matchDetail> }
type Tab = 'swipe' | 'list' | 'saved'

// Far enough to leave the screen
const EXIT = 700
const NO_FILTERS = { q: '', remote: '', level: '', salary: 0, score: 0 }

/** One round action in the rail on the right side of the video. */
function Rail({ text, label, icon, onClick, big, filled, pressed, off }: { text: string; label: string; icon: IconName; onClick: () => void; big?: boolean; filled?: boolean; pressed?: boolean; off?: boolean }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      <button type="button" onClick={onClick} disabled={off} aria-label={label} aria-pressed={pressed} className={`${big ? 'w-14 h-14 bg-green-500' : 'w-12 h-12 bg-black/45'} rounded-full backdrop-blur flex items-center justify-center shadow-lg transition-transform active:scale-90 disabled:opacity-35`}>
        <Icon name={icon} fill={filled} className="w-6 h-6" />
      </button>
      <span aria-hidden>{text}</span>
    </span>
  )
}

export default function SwipePage() {
  const session = useSession('candidate')
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [swipes, setSwipes] = useState<{ vacancy_id: string; direction: string; created_at: string }[]>([])
  const [saved, setSaved] = useState<string[]>([])
  const [tab, setTab] = useState<Tab>('swipe')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [open, setOpen] = useState<Job | null>(null)
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [match, setMatch] = useState<(Job & { matchId: string }) | null>(null)
  const [lastPass, setLastPass] = useState<string | null>(null)
  const [error, setError] = useState('')
  const startX = useRef(0)
  const busy = useRef(false)
  const moved = useRef(false)

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, vacancies, done, stars] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('vacancies').select('*, companies(name, description, website)').eq('status', 'active'),
        supabase.from('swipes').select('vacancy_id, direction, created_at').eq('candidate_id', candidateId),
        supabase.from('saved_vacancies').select('vacancy_id').eq('candidate_id', candidateId),
      ])
      const failed = me.error || vacancies.error || done.error || stars.error
      if (failed) return setError(failed.message)
      setSwipes(done.data as { vacancy_id: string; direction: string; created_at: string }[])
      setSaved((stars.data as { vacancy_id: string }[]).map(s => s.vacancy_id))
      setJobs(
        (vacancies.data as VacancyRow[])
          .map(v => ({ ...v, company: v.companies?.name ?? 'Onbekend', detail: matchDetail(me.data as CandidateRow, v) }))
          .sort((a, b) => b.detail.score - a.detail.score),
      )
    }
    load(session.candidateId)
  }, [session])

  const seen = new Map(swipes.map(s => [s.vacancy_id, s.direction]))
  const matching = (jobs ?? []).filter(
    j =>
      (!filters.q || `${j.title} ${j.company} ${j.location} ${(j.skills ?? []).join(' ')}`.toLowerCase().includes(filters.q.toLowerCase())) &&
      (!filters.remote || j.remote_type === filters.remote) &&
      (!filters.level || j.experience_level === filters.level) &&
      (!filters.salary || (j.salary_max ?? j.salary_min ?? 0) >= filters.salary) &&
      j.detail.score >= filters.score,
  )
  const queue = matching.filter(j => !seen.has(j.id))
  const current = queue[0]
  const immersive = tab === 'swipe' && !!current
  const list = tab === 'saved' ? (jobs ?? []).filter(j => saved.includes(j.id)) : matching
  const activeFilters = [filters.remote, filters.level, filters.salary, filters.score].filter(Boolean).length
  const today = swipes.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).length

  async function swipe(job: Job, direction: 'left' | 'right') {
    if (!session?.candidateId || busy.current) return
    busy.current = true
    setError('')
    setDragX(direction === 'right' ? EXIT : -EXIT)
    const supabase = createClient()
    const [{ error }] = await Promise.all([
      supabase.from('swipes').insert({ candidate_id: session.candidateId, vacancy_id: job.id, direction }),
      new Promise(r => setTimeout(r, reducedMotion() ? 0 : 420)),
    ])
    if (error) setError(error.message)
    else {
      setSwipes(prev => [...prev, { vacancy_id: job.id, direction, created_at: new Date().toISOString() }])
      setLastPass(direction === 'left' ? job.id : null)
      setOpen(null)
      // Same render as the new top card, so it never starts off screen
      setDragX(0)
      if (direction === 'right') {
        // The database trigger creates the match
        const { data } = await supabase.from('matches').select('id').eq('candidate_id', session.candidateId).eq('vacancy_id', job.id).maybeSingle()
        if (data) setMatch({ ...job, matchId: data.id })
      }
    }
    setDragX(0)
    busy.current = false
  }

  async function undo() {
    if (!lastPass || !session?.candidateId) return
    const { error } = await createClient().from('swipes').delete().eq('candidate_id', session.candidateId).eq('vacancy_id', lastPass)
    if (error) return setError(error.message)
    setSwipes(prev => prev.filter(s => s.vacancy_id !== lastPass))
    setLastPass(null)
  }

  async function toggleSave(id: string) {
    if (!session?.candidateId) return
    const has = saved.includes(id)
    const table = createClient().from('saved_vacancies')
    const { error } = has
      ? await table.delete().eq('candidate_id', session.candidateId).eq('vacancy_id', id)
      : await table.insert({ candidate_id: session.candidateId, vacancy_id: id })
    if (error) return setError(error.message)
    setSaved(prev => (has ? prev.filter(x => x !== id) : [...prev, id]))
  }

  // Arrow keys swipe on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tab !== 'swipe' || open || showFilters || match || !current) return
      if (e.key === 'ArrowLeft') swipe(current, 'left')
      if (e.key === 'ArrowRight') swipe(current, 'right')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function handleStart(clientX: number) {
    setIsDragging(true)
    moved.current = false
    startX.current = clientX
  }
  function handleMove(clientX: number) {
    if (!isDragging) return
    // A drag must not also count as a tap on the video
    if (Math.abs(clientX - startX.current) > 8) moved.current = true
    setDragX(clientX - startX.current)
  }
  function handleEnd() {
    if (!isDragging) return
    setIsDragging(false)
    if (current && dragX > 100) swipe(current, 'right')
    else if (current && dragX < -100) swipe(current, 'left')
    else setDragX(0)
  }

  if (match) {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-[#f6a08f] via-[#ef5a46] to-[#8f78e0] flex items-center justify-center z-50 overflow-hidden">
        {[
          ['top-[18%] left-[14%] w-5 h-5 bg-white', '0s'],
          ['top-[28%] right-[12%] w-8 h-8 bg-[#bcb1ea]', '-0.9s'],
          ['bottom-[20%] left-[24%] w-4 h-4 bg-[#ffd1c7]', '-1.7s'],
        ].map(([dot, delay]) => (
          <span key={dot} aria-hidden className={`float absolute rounded-full ${dot}`} style={{ animationDelay: delay }} />
        ))}
        <div className="burst text-center text-white px-6">
          <MatchScore score={match.detail.score} size={200} className="mb-6" />
          <h1 className="text-4xl font-bold mb-2">It&apos;s a Match!</h1>
          <p className="text-xl opacity-90 mb-1">{match.title}</p>
          <p className="text-lg opacity-75 mb-8">{match.company}</p>
          <div className="flex gap-3 justify-center whitespace-nowrap">
            <button onClick={() => setMatch(null)} className="px-6 py-4 bg-white/20 backdrop-blur rounded-full font-medium text-lg">
              Verder swipen
            </button>
            <Link href={`/chat?id=${match.matchId}`} className="px-6 py-4 bg-black text-white rounded-full font-semibold text-lg">
              Stuur bericht
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-dvh overflow-hidden bg-gray-50 flex flex-col max-w-lg mx-auto pb-20">
      {/* While swiping the bar floats over the video */}
      <div className={immersive ? 'absolute inset-x-0 top-0 z-20 px-3 pt-8' : ''}>
        {!immersive && (
          <header className="p-4 pb-2 flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-3">
              <div className="bg-white px-3 py-1.5 rounded-full text-sm font-medium" title="Dagen op rij geswipet">{streak(swipes.map(s => s.created_at))} dagen streak</div>
              <div className="text-sm text-gray-500">{today} vandaag</div>
            </div>
          </header>
        )}
        <div className={`flex items-center gap-2 ${immersive ? '' : 'px-4 pb-1'}`}>
          <Segmented label="Weergave" value={tab} onChange={setTab} options={[['swipe', 'Swipen'], ['list', 'Lijst'], ['saved', 'Bewaard', saved.length]]} />
          <button onClick={() => setShowFilters(true)} aria-label="Filters" className={`ml-auto flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium shadow-sm ${activeFilters ? 'bg-[#16110d] text-white' : 'bg-white'}`}>
            <Icon name="filter" className="w-4 h-4" /> Filter{activeFilters > 0 && <span className="rounded-full bg-green-500 px-1.5 text-[11px] text-white">{activeFilters}</span>}
          </button>
        </div>
      </div>

      {error && <p className="px-4 text-red-500 text-sm" role="alert">{error}</p>}

      {!jobs ? (
        <div className="m-auto">{!error && <Loading />}</div>
      ) : tab === 'swipe' ? (
        !current ? (
          <div className="m-auto text-center px-6">
            <Icon name="spark" className="w-12 h-12 mx-auto mb-4 text-green-500" />
            <h2 className="text-2xl font-bold mb-2">Je bent bij!</h2>
            <p className="text-gray-500 mb-6">{activeFilters || filters.q ? 'Niets meer binnen je filters' : 'Nieuwe vacatures komen eraan'}</p>
            <div className="flex gap-3 justify-center">
              {(activeFilters > 0 || filters.q) && (
                <button onClick={() => setFilters(NO_FILTERS)} className="bg-white px-6 py-3 rounded-full font-medium">Filters wissen</button>
              )}
              <Link href="/matches" className="bg-black text-white px-6 py-3 rounded-full font-medium">Bekijk je matches</Link>
            </div>
            {lastPass && <button onClick={undo} className="mt-4 text-sm text-gray-500 underline">↩ Laatste ongedaan maken</button>}
          </div>
        ) : (
          <>
            <div className="flex-1 relative min-h-0">
              <div
                key={current.id}
                className="card-in absolute inset-0 overflow-hidden rounded-b-[28px] bg-[#16110d] text-white cursor-grab active:cursor-grabbing select-none touch-pan-y"
                style={{
                  transform: `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
                  // Leaving: dips back first, then flies (weight). Returning: springs past centre.
                  transition: isDragging
                    ? 'none'
                    : Math.abs(dragX) >= EXIT
                      ? 'transform 0.42s cubic-bezier(0.5, -0.35, 0.75, 0.6), opacity 0.42s ease-in'
                      : 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s',
                  opacity: Math.abs(dragX) >= EXIT ? 0 : 1 - Math.abs(dragX) / 900,
                }}
                onMouseDown={e => handleStart(e.clientX)}
                onMouseMove={e => handleMove(e.clientX)}
                onMouseUp={handleEnd}
                onMouseLeave={handleEnd}
                onTouchStart={e => handleStart(e.touches[0].clientX)}
                onTouchMove={e => handleMove(e.touches[0].clientX)}
                onTouchEnd={handleEnd}
              >
                {dragX > 50 && <div className="absolute top-8 left-8 border-4 border-green-500 text-green-500 bg-white text-3xl font-bold px-4 py-2 rounded-lg rotate-[-20deg] z-10">LIKE</div>}
                {dragX < -50 && <div className="absolute top-8 right-8 border-4 border-red-500 text-red-500 bg-white text-3xl font-bold px-4 py-2 rounded-lg rotate-[20deg] z-10">NOPE</div>}
                <Reel media={current.media?.length ? current.media : [photo(current.id)]} paused={!!open || showFilters} canTap={() => !moved.current} />
                <MatchScore key={current.id} score={current.detail.score} size={92} className="pointer-events-none absolute left-3 top-24" />

                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-3 p-4">
                  <div key={current.id} className="min-w-0 flex-1 space-y-2 [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]">
                    <p style={{ '--step': 1 } as React.CSSProperties} className="rise flex items-center gap-2 font-semibold">
                      <span className="w-9 h-9 shrink-0 rounded-full border-2 border-white bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] flex items-center justify-center">{current.company[0]}</span>
                      <span className="truncate">{current.company}</span>
                    </p>
                    <h2 style={{ '--step': 2 } as React.CSSProperties} className="rise text-2xl font-semibold leading-tight">{current.title}</h2>
                    <p style={{ '--step': 3 } as React.CSSProperties} className="rise text-sm text-white/90">
                      {salaryText(current.salary_min, current.salary_max)} · {current.location || 'Onbekend'} · {REMOTE_LABEL[current.remote_type]} · {LEVEL_LABEL[current.experience_level]}
                    </p>
                    <p style={{ '--step': 4 } as React.CSSProperties} className="rise line-clamp-2 text-sm text-white/85">{current.description}</p>
                    <div style={{ '--step': 5 } as React.CSSProperties} className="rise flex flex-wrap gap-1.5">
                      {(current.skills ?? []).slice(0, 4).map(skill => (
                        <span key={skill} className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium backdrop-blur">{skill}</span>
                      ))}
                    </div>
                  </div>

                  {/* TikTok-style rail; presses here must not start a drag */}
                  <div className="pointer-events-auto flex flex-col items-center gap-2.5 text-[11px]" onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
                    <Rail text="Interesse" label="Interessant" icon="heart" filled big onClick={() => swipe(current, 'right')} />
                    <Rail text="Nee" label="Niet interessant" icon="cross" onClick={() => swipe(current, 'left')} />
                    <Rail text="Bewaar" label="Bewaren" icon="star" filled={saved.includes(current.id)} pressed={saved.includes(current.id)} onClick={() => toggleSave(current.id)} />
                    <Rail text="Info" label="Waarom deze match?" icon="info" onClick={() => setOpen(current)} />
                    <Rail text="Terug" label="Ongedaan maken" icon="undo" off={!lastPass} onClick={undo} />
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
          <SearchField value={filters.q} onChange={q => setFilters({ ...filters, q })} placeholder="Functie, bedrijf, plaats of skill" />
          {tab === 'list' && (
            <ActiveFilters
              chips={[
                ...(filters.remote ? [[REMOTE_LABEL[filters.remote], () => setFilters({ ...filters, remote: '' })] as [string, () => void]] : []),
                ...(filters.level ? [[LEVEL_LABEL[filters.level], () => setFilters({ ...filters, level: '' })] as [string, () => void]] : []),
                ...(filters.salary ? [[`Vanaf €${filters.salary}`, () => setFilters({ ...filters, salary: 0 })] as [string, () => void]] : []),
                ...(filters.score ? [[`Match ${filters.score}%+`, () => setFilters({ ...filters, score: 0 })] as [string, () => void]] : []),
              ]}
              count={list.length}
              noun={['vacature', 'vacatures']}
              onReset={() => setFilters(NO_FILTERS)}
            />
          )}
          {list.length === 0 && <p className="text-center text-gray-500 py-10">{tab === 'saved' ? 'Tik op ⭐ om een vacature te bewaren.' : 'Geen vacatures gevonden.'}</p>}
          {list.map(job => (
            <button key={job.id} onClick={() => setOpen(job)} className="w-full text-left bg-white rounded-3xl shadow-sm p-4 flex gap-3">
              <span className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-[#f6a08f] to-[#8f78e0] text-white font-bold flex items-center justify-center">{job.company[0]}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold truncate">{job.title}</span>
                <span className="block text-sm text-gray-500 truncate">{job.company} · {job.location} · {REMOTE_LABEL[job.remote_type]}</span>
                <span className="block text-sm font-medium">{salaryText(job.salary_min, job.salary_max)}</span>
                <span className="block text-xs text-gray-400 mt-1">
                  {ago(job.created_at)} geleden
                  {seen.get(job.id) === 'right' ? ' · ♥ gereageerd' : seen.get(job.id) === 'left' ? ' · overgeslagen' : ''}
                  {saved.includes(job.id) ? ' · ⭐' : ''}
                </span>
              </span>
              <span className="text-green-600 font-bold">{job.detail.score}%</span>
            </button>
          ))}
        </div>
      )}

      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)}>
          <div>
            <p className="text-lg text-gray-600">{open.company}</p>
            <p className="text-gray-500">📍 {open.location} · {REMOTE_LABEL[open.remote_type]} · {LEVEL_LABEL[open.experience_level]} · {CONTRACT_LABEL[open.contract_type ?? 'vast']}</p>
            <p className="text-xl font-semibold mt-2">{salaryText(open.salary_min, open.salary_max)}</p>
          </div>
          <div>
            <MatchScore score={open.detail.score} className="mb-5" />
            <ScoreBreakdown detail={open.detail} />
          </div>
          <div>
            <h3 className="font-semibold mb-1">Over de functie</h3>
            <p className="text-gray-600 whitespace-pre-line leading-relaxed">{open.description}</p>
          </div>
          {open.companies?.description && (
            <div>
              <h3 className="font-semibold mb-1">Over {open.company}</h3>
              <p className="text-gray-600 leading-relaxed">{open.companies.description}</p>
              {/^https?:\/\//.test(open.companies.website ?? '') && (
                <a href={open.companies.website!} target="_blank" rel="noreferrer" className="text-green-600 text-sm">Website →</a>
              )}
            </div>
          )}
          <div className="flex gap-3">
            <button onClick={() => toggleSave(open.id)} className="flex-1 py-3 rounded-full bg-gray-100 font-medium">{saved.includes(open.id) ? '⭐ Bewaard' : '☆ Bewaren'}</button>
            {!seen.has(open.id) && (
              <button onClick={() => swipe(open, 'right')} className="flex-1 py-3 rounded-full bg-black text-white font-medium">♥ Interesse</button>
            )}
          </div>
        </Sheet>
      )}

      {showFilters && (
        <Sheet title="Filters" onClose={() => setShowFilters(false)}>
          {(
            [
              ['Werkwijze', 'remote', [['', 'Alles'], ['remote', 'Remote'], ['hybrid', 'Hybride'], ['onsite', 'Kantoor']]],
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
            <button onClick={() => setShowFilters(false)} className="flex-1 py-3 rounded-full bg-black text-white font-medium">Toon {matching.length} {matching.length === 1 ? 'vacature' : 'vacatures'}</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
