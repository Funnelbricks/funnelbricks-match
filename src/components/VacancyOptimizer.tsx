'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import Sheet from '@/components/Sheet'
import { matchScore } from '@/lib/score'
import { normalizeSkill, relatedSkills } from '@/lib/matching/skills-graph'
import { analyse, applyAll, cleanRewrite, type Suggestion } from '@/lib/optimize'
import { createClient, DEMO } from '@/lib/supabase/client'
import type { CompanyData } from '@/lib/company'
import type { VacancyRow } from '@/lib/types'

export function review(data: CompanyData, v: VacancyRow) {
  const candidates = [...new Map(data.applicants.map(a => [a.candidate.id, a.candidate])).values()]
  const average = (next: VacancyRow) => (candidates.length ? Math.round(candidates.reduce((n, c) => n + matchScore(c, next), 0) / candidates.length) : 0)
  // Who is worth looking at for this role
  const strong = (next: VacancyRow) => candidates.filter(c => matchScore(c, next) >= 70).length
  return { ...analyse(v, { candidates, related: relatedSkills, norm: normalizeSkill }), average, strong }
}

interface Props {
  data: CompanyData
  vacancies: VacancyRow[]
  onClose: () => void
  onApply: (id: string, patch: object) => Promise<boolean>
}

export default function VacancyOptimizer({ data, vacancies, onClose, onApply }: Props) {
  // Frozen at opening, so applying does not reshuffle the list under the user
  const [items] = useState(() =>
    vacancies.map(v => ({ v, ...review(data, v) })).filter(i => i.suggestions.length).sort((a, b) => a.score - b.score),
  )
  const key = (id: string, s: Suggestion) => `${id}|${s.id}`
  const [off, setOff] = useState<string[]>(() =>
    // A change that lowers the average match starts unchecked
    items.flatMap(i => i.suggestions.filter(s => i.average({ ...i.v, ...s.apply(i.v) } as VacancyRow) < i.average(i.v)).map(s => key(i.v.id, s))),
  )
  const [rewrites, setRewrites] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [done, setDone] = useState(0)
  const [note, setNote] = useState('')

  const chosen = (i: (typeof items)[number]) => i.suggestions.filter(s => !off.includes(key(i.v.id, s)))
  const result = (i: (typeof items)[number]) => {
    const { next, patch } = applyAll(i.v, chosen(i))
    const description = rewrites[i.v.id]
    return { next: next as VacancyRow, patch: description ? { ...patch, description } : patch }
  }
  const total = items.reduce((n, i) => n + (Object.keys(result(i).patch).length ? 1 : 0), 0)

  async function rewrite(v: VacancyRow) {
    setBusy(v.id)
    setNote('')
    const { data: answer, error } = await createClient().functions.invoke('improve-vacancy', { body: { title: v.title, description: v.description, skills: v.skills } })
    const text = cleanRewrite(answer?.description)
    if (error || !text) setNote('De AI-herschrijver is niet beschikbaar. De andere verbeteringen werken gewoon.')
    else setRewrites(prev => ({ ...prev, [v.id]: text }))
    setBusy('')
  }

  async function apply() {
    setBusy('all')
    let count = 0
    for (const i of items) {
      const { patch } = result(i)
      if (Object.keys(patch).length && (await onApply(i.v.id, patch))) count++
    }
    setBusy('')
    setDone(count)
  }

  return (
    <Sheet title="Slim verbeteren" onClose={onClose}>
      {done > 0 ? (
        <div className="burst text-center py-10" role="status">
          <span className="mx-auto mb-4 flex w-16 h-16 items-center justify-center rounded-full bg-green-500 text-white">
            <Icon name="spark" className="w-8 h-8" fill />
          </span>
          <p className="text-xl font-semibold">{done} {done === 1 ? 'vacature' : 'vacatures'} verbeterd</p>
          <p className="text-gray-500 mt-1">Kandidaten zien de nieuwe versie direct.</p>
          <button onClick={onClose} className="mt-6 rounded-full bg-black px-8 py-3 font-medium text-white">Klaar</button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-gray-500">Niets te verbeteren. Je vacatures zijn op orde.</p>
      ) : (
        <>
          <p className="text-sm text-gray-500">Vink uit wat je niet wilt. Er verandert niets totdat je op toepassen tikt.</p>
          {items.map(i => {
            const { next } = result(i)
            const before = i.average(i.v)
            const after = i.average(next)
            return (
              <section key={i.v.id} className="card p-4">
                <h3 className="font-semibold">{i.v.title}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Kwaliteit {i.score} → <b className="text-teal-700">{analyse(next, { candidates: data.applicants.map(a => a.candidate), related: relatedSkills, norm: normalizeSkill }).score}</b>
                  {before > 0 && <> · gem. match {before}% → <b className={after >= before ? 'text-teal-700' : 'text-red-700'}>{after}%</b> · sterke kandidaten {i.strong(i.v)} → {i.strong(next)}</>}
                </p>
                <ul className="mt-3 space-y-2">
                  {i.suggestions.map(s => (
                    <li key={s.id}>
                      <label className="flex gap-3 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-1 accent-black"
                          checked={!off.includes(key(i.v.id, s))}
                          onChange={e => setOff(prev => (e.target.checked ? prev.filter(k => k !== key(i.v.id, s)) : [...prev, key(i.v.id, s)]))}
                        />
                        <span>
                          <span className="block font-medium">{s.label}</span>
                          <span className="block text-gray-500">{s.why}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                {!DEMO && (
                  <button onClick={() => rewrite(i.v)} disabled={busy === i.v.id} className="mt-3 flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-sm font-medium disabled:opacity-60">
                    <Icon name="spark" className="w-4 h-4" fill /> {busy === i.v.id ? 'AI schrijft...' : rewrites[i.v.id] ? 'Opnieuw herschrijven' : 'Tekst herschrijven met AI'}
                  </button>
                )}
                {rewrites[i.v.id] && (
                  <textarea
                    value={rewrites[i.v.id]}
                    onChange={e => setRewrites(prev => ({ ...prev, [i.v.id]: e.target.value }))}
                    aria-label={`Nieuwe tekst voor ${i.v.title}`}
                    className="mt-3 w-full h-48 rounded-2xl border p-3 text-sm"
                  />
                )}
              </section>
            )
          })}
          {note && <p className="text-sm text-red-700" role="alert">{note}</p>}
          <button onClick={apply} disabled={!total || busy === 'all'} className="sticky bottom-3 w-full rounded-full bg-black py-4 font-medium text-white shadow-lg disabled:opacity-50">
            {busy === 'all' ? 'Bezig...' : `Toepassen op ${total} ${total === 1 ? 'vacature' : 'vacatures'}`}
          </button>
        </>
      )}
    </Sheet>
  )
}
