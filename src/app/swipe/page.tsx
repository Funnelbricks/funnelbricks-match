'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import ScoreBreakdown from '@/components/ScoreBreakdown'
import Sheet from '@/components/Sheet'
import { matchDetail } from '@/lib/score'
import { useSession } from '@/lib/session'
import { streak } from '@/lib/streak'
import { createClient } from '@/lib/supabase/client'
import { CONTRACT_LABEL, LEVEL_LABEL, REMOTE_LABEL, ago, salaryText, type CandidateRow, type VacancyRow } from '@/lib/types'

type Job = VacancyRow & { company: string; detail: ReturnType<typeof matchDetail> }
type Tab = 'swipe' | 'list' | 'saved'

const NO_FILTERS = { q: '', remote: '', level: '', salary: 0, score: 0 }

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
  const next = queue[1]
  const list = tab === 'saved' ? (jobs ?? []).filter(j => saved.includes(j.id)) : matching
  const activeFilters = [filters.remote, filters.level, filters.salary, filters.score].filter(Boolean).length
  const today = swipes.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).length

  async function swipe(job: Job, direction: 'left' | 'right') {
    if (!session?.candidateId || busy.current) return
    busy.current = true
    setError('')
    setDragX(direction === 'right' ? 500 : -500)
    const supabase = createClient()
    const [{ error }] = await Promise.all([
      supabase.from('swipes').insert({ candidate_id: session.candidateId, vacancy_id: job.id, direction }),
      new Promise(r => setTimeout(r, 200)),
    ])
    if (error) setError(error.message)
    else {
      setSwipes(prev => [...prev, { vacancy_id: job.id, direction, created_at: new Date().toISOString() }])
      setLastPass(direction === 'left' ? job.id : null)
      setOpen(null)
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
    startX.current = clientX
  }
  function handleMove(clientX: number) {
    if (isDragging) setDragX(clientX - startX.current)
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
      <div className="fixed inset-0 bg-gradient-to-b from-green-400 via-green-500 to-emerald-600 flex items-center justify-center z-50">
        <div className="text-center text-white px-6">
          <div className="text-7xl mb-4 animate-bounce">🎉</div>
          <h1 className="text-4xl font-bold mb-2">It&apos;s a Match!</h1>
          <p className="text-xl opacity-90 mb-1">{match.title}</p>
          <p className="text-lg opacity-75 mb-8">{match.company} • {match.detail.score}%</p>
          <div className="flex gap-4 justify-center">
            <button onClick={() => setMatch(null)} className="px-8 py-4 bg-white/20 backdrop-blur rounded-full font-medium text-lg">
              Verder swipen
            </button>
            <Link href={`/chat?id=${match.matchId}`} className="px-8 py-4 bg-white text-green-600 rounded-full font-semibold text-lg">
              Stuur bericht
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-dvh bg-gray-100 flex flex-col max-w-lg mx-auto pb-16">
      <header className="p-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg" />
          <span className="font-bold text-lg">JobMatch</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-orange-100 text-orange-600 px-3 py-1.5 rounded-full text-sm font-medium" title="Dagen op rij geswipet">
            <span>🔥</span>
            <span>{streak(swipes.map(s => s.created_at))}</span>
          </div>
          <div className="text-sm text-gray-500">{today} vandaag</div>
        </div>
      </header>

      <div className="px-4 pb-1 flex items-center gap-2">
        {([['swipe', 'Swipen'], ['list', 'Alle vacatures'], ['saved', `Bewaard (${saved.length})`]] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${tab === key ? 'bg-black text-white' : 'bg-white text-gray-600'}`}
          >
            {label}
          </button>
        ))}
        <button onClick={() => setShowFilters(true)} aria-label="Filters" className="ml-auto px-3 py-1.5 rounded-full text-sm bg-white text-gray-600 whitespace-nowrap">
          ⚙ {activeFilters || ''}
        </button>
      </div>

      {error && <p className="px-4 text-red-500 text-sm" role="alert">{error}</p>}

      {!jobs ? (
        <p className="m-auto text-gray-500">{error ? '' : 'Laden...'}</p>
      ) : tab === 'swipe' ? (
        !current ? (
          <div className="m-auto text-center px-6">
            <div className="text-6xl mb-4">✨</div>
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
              {next && <div className="absolute inset-4 bg-white rounded-3xl shadow-lg scale-95 opacity-50" />}
              <div
                key={current.id}
                className="absolute inset-4 bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col cursor-grab active:cursor-grabbing select-none touch-pan-y"
                style={{
                  transform: `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
                  transition: isDragging ? 'none' : 'transform 0.3s ease-out',
                  opacity: Math.max(0.2, 1 - Math.abs(dragX) / 600),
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
                <div className="absolute top-4 right-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full font-bold text-lg shadow-lg z-10">
                  {current.detail.score}%
                </div>
                <div className="h-28 shrink-0 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                  <span className="text-5xl font-bold text-white/20">{current.company[0]}</span>
                </div>
                <div className="p-5 space-y-3 overflow-y-auto">
                  <div>
                    <h2 className="text-2xl font-bold">{current.title}</h2>
                    <p className="text-gray-600 text-lg">{current.company}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-500">
                    <span>📍 {current.location || 'Onbekend'}</span>
                    <span>🏠 {REMOTE_LABEL[current.remote_type]}</span>
                    <span>🎯 {LEVEL_LABEL[current.experience_level]}</span>
                  </div>
                  <p className="text-xl font-semibold">{salaryText(current.salary_min, current.salary_max)}</p>
                  <div className="flex flex-wrap gap-2">
                    {(current.skills ?? []).map(skill => (
                      <span key={skill} className="bg-gray-100 px-3 py-1.5 rounded-full text-sm font-medium">{skill}</span>
                    ))}
                  </div>
                  <p className="text-gray-600 leading-relaxed">{current.description}</p>
                  <button onClick={() => setOpen(current)} className="text-green-600 font-medium">Waarom deze match? →</button>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 flex justify-center items-center gap-4">
              <button onClick={undo} disabled={!lastPass} aria-label="Ongedaan maken" className="w-12 h-12 rounded-full bg-white shadow text-xl disabled:opacity-30">↩</button>
              <button onClick={() => swipe(current, 'left')} aria-label="Niet interessant" className="w-16 h-16 rounded-full bg-white shadow-lg text-3xl hover:scale-110 active:scale-95 transition-transform">✕</button>
              <button onClick={() => swipe(current, 'right')} aria-label="Interessant" className="w-20 h-20 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 shadow-lg text-4xl text-white hover:scale-110 active:scale-95 transition-transform">♥</button>
              <button
                onClick={() => toggleSave(current.id)}
                aria-label="Bewaren"
                aria-pressed={saved.includes(current.id)}
                className={`w-16 h-16 rounded-full shadow-lg text-2xl hover:scale-110 active:scale-95 transition-transform ${saved.includes(current.id) ? 'bg-yellow-300' : 'bg-white'}`}
              >
                ⭐
              </button>
            </div>
          </>
        )
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
          <input
            value={filters.q}
            onChange={e => setFilters({ ...filters, q: e.target.value })}
            placeholder="Zoek op functie, bedrijf, plaats of skill"
            aria-label="Zoeken"
            className="w-full bg-white rounded-full px-5 py-3"
          />
          {list.length === 0 && <p className="text-center text-gray-500 py-10">{tab === 'saved' ? 'Tik op ⭐ om een vacature te bewaren.' : 'Geen vacatures gevonden.'}</p>}
          {list.map(job => (
            <button key={job.id} onClick={() => setOpen(job)} className="w-full text-left bg-white rounded-2xl shadow-sm p-4 flex gap-3">
              <span className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 text-white font-bold flex items-center justify-center">{job.company[0]}</span>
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
            <h3 className="font-semibold mb-2">Jouw match: <span className="text-green-600">{open.detail.score}%</span></h3>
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
            <button onClick={() => toggleSave(open.id)} className="flex-1 py-3 rounded-xl bg-gray-100 font-medium">{saved.includes(open.id) ? '⭐ Bewaard' : '☆ Bewaren'}</button>
            {!seen.has(open.id) && (
              <button onClick={() => swipe(open, 'right')} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium">♥ Interesse</button>
            )}
          </div>
        </Sheet>
      )}

      {showFilters && (
        <Sheet title="Filters" onClose={() => setShowFilters(false)}>
          {(
            [
              ['remote', 'Werkwijze', REMOTE_LABEL],
              ['level', 'Ervaring', LEVEL_LABEL],
            ] as const
          ).map(([key, label, options]) => (
            <label key={key} className="block text-sm text-gray-500">
              {label}
              <select value={filters[key]} onChange={e => setFilters({ ...filters, [key]: e.target.value })} className="mt-1 w-full border rounded-lg px-3 py-2 text-gray-900">
                <option value="">Alles</option>
                {Object.entries(options).map(([value, text]) => (
                  <option key={value} value={value}>{text}</option>
                ))}
              </select>
            </label>
          ))}
          <label className="block text-sm text-gray-500">
            Minimaal salaris (p/m): {filters.salary ? `€${filters.salary}` : 'geen'}
            <input type="range" min="0" max="7000" step="250" value={filters.salary} onChange={e => setFilters({ ...filters, salary: Number(e.target.value) })} className="w-full accent-green-500" />
          </label>
          <label className="block text-sm text-gray-500">
            Minimale match score: {filters.score}%
            <input type="range" min="0" max="90" step="10" value={filters.score} onChange={e => setFilters({ ...filters, score: Number(e.target.value) })} className="w-full accent-green-500" />
          </label>
          <div className="flex gap-3">
            <button onClick={() => setFilters(NO_FILTERS)} className="flex-1 py-3 rounded-xl bg-gray-100 font-medium">Wissen</button>
            <button onClick={() => setShowFilters(false)} className="flex-1 py-3 rounded-xl bg-black text-white font-medium">Toon {matching.length}</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
