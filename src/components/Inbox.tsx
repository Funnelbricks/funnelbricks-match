'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import type { Interest } from '@/lib/company'
import { timeLeft } from '@/lib/deadline'
import { LEVEL_LABEL, salaryText } from '@/lib/types'

/** New interest, anonymous until the company says yes. */
export default function Inbox({ pending, onAnswer }: { pending: Interest[]; onAnswer: (id: string, status: 'matched' | 'rejected') => Promise<boolean> }) {
  const [busy, setBusy] = useState('')
  if (!pending.length) return null

  async function answer(id: string, status: 'matched' | 'rejected') {
    setBusy(id)
    await onAnswer(id, status)
    setBusy('')
  }

  return (
    <section className="mb-4" aria-label="Nieuwe interesse">
      <h2 className="text-lg font-semibold">Wacht op jouw antwoord ({pending.length})</h2>
      <p className="text-sm text-gray-500">Naam, CV en chat zie je na je ja. Antwoorden binnen 72 uur telt mee in de score die kandidaten zien.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {pending.map((p, i) => {
          const left = timeLeft(p.respondBy)
          return (
            <article key={p.id} className="rise card flex flex-col gap-3 p-4" style={{ '--step': i } as React.CSSProperties}>
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 shrink-0 rounded-full bg-gray-100 flex items-center justify-center text-gray-400"><Icon name="user" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.candidate.name}</p>
                  <p className="truncate text-xs text-gray-500">{p.vacancy.title}</p>
                </div>
                <span className="text-xl font-semibold">{p.detail.score}%</span>
              </div>
              <p className={`text-xs font-medium ${left === 'te laat' || left.includes('uur') ? 'text-orange-700' : 'text-gray-500'}`}>⏱ {left === 'te laat' ? 'Te laat: antwoord alsnog' : `${left} om te antwoorden`}</p>
              <p className="text-sm text-gray-600">
                {LEVEL_LABEL[p.candidate.experience_level]}
                {p.detail.distance !== null && ` · ${p.detail.distance} km`} · {salaryText(p.candidate.salary_min, p.candidate.salary_max)}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(p.candidate.skills ?? []).map(s => <span key={s} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs">{s}</span>)}
              </div>
              {p.answers.map((a, n) => (
                <p key={n} className="rounded-2xl bg-purple-50 px-3 py-2 text-sm">
                  <span className="block text-xs text-gray-500">{p.vacancy.questions?.[n]}</span>
                  {a}
                </p>
              ))}
              {p.detail.blockers.length > 0 && <p className="text-xs text-orange-700">Let op: {p.detail.blockers.join(' · ')}</p>}
              <div className="mt-auto flex gap-2 pt-1">
                <button disabled={busy === p.id} onClick={() => answer(p.id, 'rejected')} className="flex-1 rounded-full bg-gray-100 py-2.5 text-sm font-medium disabled:opacity-50">Nee, bedankt</button>
                <button disabled={busy === p.id} onClick={() => answer(p.id, 'matched')} className="flex-1 rounded-full bg-black py-2.5 text-sm font-medium text-white disabled:opacity-50">Ja, match</button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
