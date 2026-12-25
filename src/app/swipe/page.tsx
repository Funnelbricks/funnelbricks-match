'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'
import { matchScore } from '@/lib/score'
import { REMOTE_LABEL, salaryText, type CandidateRow, type VacancyRow } from '@/lib/types'

interface Card {
  id: string
  title: string
  company: string
  salary: string
  location: string
  remote: string
  skills: string[]
  score: number
  description: string
}

export default function SwipePage() {
  const session = useSession('candidate')
  const [cards, setCards] = useState<Card[] | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [match, setMatch] = useState<(Card & { matchId?: string }) | null>(null)
  const [todaySwipes, setTodaySwipes] = useState(0)
  const [error, setError] = useState('')
  const startX = useRef(0)
  const busy = useRef(false)

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, vacancies, swipes] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('vacancies').select('*, companies(name)').eq('status', 'active'),
        supabase.from('swipes').select('vacancy_id, created_at').eq('candidate_id', candidateId),
      ])
      const failed = me.error || vacancies.error || swipes.error
      if (failed) return setError(failed.message)

      const seen = new Set(swipes.data!.map(s => s.vacancy_id))
      const midnight = new Date().setHours(0, 0, 0, 0)
      setTodaySwipes(swipes.data!.filter(s => Date.parse(s.created_at) >= midnight).length)
      setCards(
        (vacancies.data as VacancyRow[])
          .filter(v => !seen.has(v.id))
          .map(v => ({
            id: v.id,
            title: v.title,
            company: v.companies?.name ?? 'Onbekend',
            salary: salaryText(v.salary_min, v.salary_max),
            location: v.location || 'Onbekend',
            remote: REMOTE_LABEL[v.remote_type] ?? v.remote_type,
            skills: v.skills ?? [],
            score: matchScore(me.data as CandidateRow, v),
            description: v.description ?? '',
          }))
          .sort((a, b) => b.score - a.score),
      )
    }
    load(session.candidateId)
  }, [session])

  const current = cards?.[currentIndex]
  const next = cards?.[currentIndex + 1]

  // Touch/mouse handlers
  function handleStart(clientX: number) {
    setIsDragging(true)
    startX.current = clientX
  }

  function handleMove(clientX: number) {
    if (!isDragging) return
    setDragX(clientX - startX.current)
  }

  function handleEnd() {
    if (!isDragging) return
    setIsDragging(false)

    if (dragX > 100) {
      swipe('right')
    } else if (dragX < -100) {
      swipe('left')
    } else {
      setDragX(0)
    }
  }

  async function swipe(direction: 'left' | 'right') {
    if (!current || !session?.candidateId || busy.current) return
    busy.current = true
    setError('')
    setDragX(direction === 'right' ? 500 : -500)

    const supabase = createClient()
    const { error } = await supabase
      .from('swipes')
      .insert({ candidate_id: session.candidateId, vacancy_id: current.id, direction })

    if (error) {
      setError(error.message)
    } else {
      if (direction === 'right') {
        // The database trigger creates the match
        const { data } = await supabase
          .from('matches')
          .select('id')
          .eq('candidate_id', session.candidateId)
          .eq('vacancy_id', current.id)
          .maybeSingle()
        if (data) setMatch({ ...current, matchId: data.id })
      }
      setCurrentIndex(prev => prev + 1)
      setTodaySwipes(prev => prev + 1)
    }
    setDragX(0)
    busy.current = false
  }

  // Rotation based on drag
  const rotation = dragX / 20
  const opacity = Math.max(0, 1 - Math.abs(dragX) / 300)

  // Like/Nope indicators
  const showLike = dragX > 50
  const showNope = dragX < -50

  if (match) {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-green-400 via-green-500 to-emerald-600 flex items-center justify-center z-50">
        <div className="text-center text-white px-6 animate-in zoom-in duration-300">
          <div className="text-7xl mb-4 animate-bounce">🎉</div>
          <h1 className="text-4xl font-bold mb-2">It&apos;s a Match!</h1>
          <p className="text-xl opacity-90 mb-1">{match.title}</p>
          <p className="text-lg opacity-75 mb-8">{match.company} • {match.score}%</p>
          
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => setMatch(null)}
              className="px-8 py-4 bg-white/20 backdrop-blur rounded-full font-medium text-lg"
            >
              Verder swipen
            </button>
            <Link
              href={`/chat?id=${match.matchId}`}
              className="px-8 py-4 bg-white text-green-600 rounded-full font-semibold text-lg"
            >
              Stuur bericht
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center px-6">
          {error ? (
            <p className="text-red-500">{error}</p>
          ) : !cards ? (
            <p className="text-gray-500">Laden...</p>
          ) : (
            <>
              <div className="text-6xl mb-4">✨</div>
              <h2 className="text-2xl font-bold mb-2">Je bent bij!</h2>
              <p className="text-gray-500 mb-6">Nieuwe vacatures komen eraan</p>
              <Link href="/matches" className="bg-black text-white px-6 py-3 rounded-full font-medium">
                Bekijk je matches
              </Link>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="h-dvh bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg" />
          <span className="font-bold text-lg">Funnelbricks</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-500">{todaySwipes} vandaag</div>
        </div>
      </header>

      {error && <p className="px-4 pb-2 text-red-500 text-sm">{error}</p>}

      {/* Cards container */}
      <div className="flex-1 relative px-4 pb-4">
        {/* Next card (background) */}
        {next && (
          <div className="absolute inset-4 bg-white rounded-3xl shadow-lg transform scale-95 opacity-50" />
        )}

        {/* Current card */}
        <div
          className="absolute inset-4 bg-white rounded-3xl shadow-xl overflow-hidden cursor-grab active:cursor-grabbing select-none"
          style={{
            transform: `translateX(${dragX}px) rotate(${rotation}deg)`,
            transition: isDragging ? 'none' : 'transform 0.3s ease-out',
            opacity,
          }}
          onMouseDown={(e) => handleStart(e.clientX)}
          onMouseMove={(e) => handleMove(e.clientX)}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={(e) => handleStart(e.touches[0].clientX)}
          onTouchMove={(e) => handleMove(e.touches[0].clientX)}
          onTouchEnd={handleEnd}
        >
          {/* Like/Nope overlays */}
          {showLike && (
            <div className="absolute top-8 left-8 border-4 border-green-500 text-green-500 text-3xl font-bold px-4 py-2 rounded-lg rotate-[-20deg] z-10">
              LIKE
            </div>
          )}
          {showNope && (
            <div className="absolute top-8 right-8 border-4 border-red-500 text-red-500 text-3xl font-bold px-4 py-2 rounded-lg rotate-[20deg] z-10">
              NOPE
            </div>
          )}

          {/* Score badge */}
          <div className="absolute top-4 right-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full font-bold text-lg shadow-lg z-10">
            {current.score}%
          </div>

          {/* Company header */}
          <div className="h-32 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
            <span className="text-5xl font-bold text-white/20">{current.company[0]}</span>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(100%-8rem)]">
            <div>
              <h2 className="text-2xl font-bold">{current.title}</h2>
              <p className="text-gray-600 text-lg">{current.company}</p>
            </div>

            <div className="flex items-center gap-4 text-gray-500">
              <span>📍 {current.location}</span>
              <span>🏠 {current.remote}</span>
            </div>

            <p className="text-xl font-semibold text-gray-900">{current.salary}</p>

            <div className="flex flex-wrap gap-2">
              {current.skills.map((skill) => (
                <span key={skill} className="bg-gray-100 px-3 py-1.5 rounded-full text-sm font-medium">
                  {skill}
                </span>
              ))}
            </div>

            <p className="text-gray-600 leading-relaxed">{current.description}</p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="p-6 flex justify-center gap-6 pb-24">
        <button
          onClick={() => swipe('left')}
          aria-label="Niet interessant"
          className="w-16 h-16 rounded-full bg-white shadow-lg flex items-center justify-center text-3xl hover:scale-110 active:scale-95 transition-transform"
        >
          ✕
        </button>
        <button
          onClick={() => swipe('right')}
          aria-label="Interessant"
          className="w-20 h-20 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 shadow-lg flex items-center justify-center text-4xl text-white hover:scale-110 active:scale-95 transition-transform"
        >
          ♥
        </button>
      </div>
    </div>
  )
}
