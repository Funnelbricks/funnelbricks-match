'use client'

import Link from 'next/link'
import CvUpload from '@/components/CvUpload'
import { openCv, uploadCv } from '@/lib/cv'
import Icon from '@/components/Icon'
import { useEffect, useState } from 'react'
import Loading from '@/components/Loading'
import { useSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import { LEVEL_LABEL, REMOTE_LABEL, initials, salaryText, type CandidateRow } from '@/lib/types'

const FIELD = 'mt-1 w-full border rounded-full px-4 py-2 text-gray-900'
const CARD = 'card p-6'

export default function ProfilePage() {
  const session = useSession('candidate')
  const [profile, setProfile] = useState<CandidateRow | null>(null)
  const [draft, setDraft] = useState<CandidateRow | null>(null)
  const [skill, setSkill] = useState('')
  const [stats, setStats] = useState({ swipes: 0, matches: 0, chats: 0 })
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, swipes, matches] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('swipes').select('id').eq('candidate_id', candidateId),
        supabase.from('matches').select('id, messages(id)').eq('candidate_id', candidateId),
      ])
      if (me.error) return setStatus(me.error.message)
      setProfile(me.data as CandidateRow)
      const found = (matches.data ?? []) as { messages: unknown[] }[]
      setStats({ swipes: swipes.data?.length ?? 0, matches: found.length, chats: found.filter(m => m.messages.length).length })
    }
    load(session.candidateId)
  }, [session])

  if (!profile) return <Loading error={status} />

  async function save(patch: Partial<CandidateRow>) {
    const { error } = await createClient().from('candidates').update(patch).eq('id', profile!.id)
    setStatus(error?.message ?? '')
    if (!error) setProfile(prev => ({ ...prev!, ...patch }))
    return !error
  }

  const skills = profile.skills ?? []
  const checks: [unknown, string][] = [
    [profile.summary, 'een korte bio'],
    [skills.length >= 3, 'minimaal 3 skills'],
    [profile.location, 'je locatie'],
    [profile.salary_min, 'je salariswens'],
    [profile.cv_url, 'je CV'],
    [profile.linkedin_url, 'je LinkedIn'],
  ]
  const missing = checks.filter(c => !c[0]).map(c => c[1])
  const completeness = Math.round(((checks.length - missing.length + 1) / (checks.length + 1)) * 100)

  async function addSkill(e: React.FormEvent) {
    e.preventDefault()
    const value = skill.trim()
    if (!value || skills.some(s => s.toLowerCase() === value.toLowerCase())) return setSkill('')
    if (await save({ skills: [...skills, value] })) setSkill('')
  }

  const set = (patch: Partial<CandidateRow>) => setDraft({ ...draft!, ...patch })
  const num = (v: string) => (v ? Math.max(0, Math.round(Number(v))) : null)
  const text = (label: string, key: 'name' | 'location' | 'linkedin_url', type = 'text') => (
    <label className="block text-sm text-gray-500">
      {label}
      <input type={type} value={draft![key] ?? ''} onChange={e => set({ [key]: e.target.value })} required={key === 'name'} className={FIELD} />
    </label>
  )

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      <header className="max-w-2xl mx-auto p-4 pb-0 flex justify-between items-center">
        <h1 className="text-2xl font-semibold tracking-tight">Profiel</h1>
        <Link href="/settings" className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center" aria-label="Instellingen"><Icon name="gear" /></Link>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <div className="card overflow-hidden">
          <div className="h-24 bg-gradient-to-br from-[#f6a08f] via-[#ef5a46] to-[#8f78e0]" />
          <div className="px-6 pb-6">
            <div className="flex items-start gap-4 -mt-10">
              <div className="w-20 h-20 shrink-0 rounded-full bg-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-bold text-gray-600">
                {initials(profile.name)}
              </div>
              <div className="pt-12">
                <h2 className="text-xl font-bold">{profile.name}</h2>
                <p className="text-gray-500">{LEVEL_LABEL[profile.experience_level]}{profile.location ? ` · ${profile.location}` : ''}</p>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-500">Profiel compleetheid</span>
                <span className="font-medium">{completeness}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full" style={{ width: `${completeness}%` }} />
              </div>
              {missing.length > 0 && <p className="text-xs text-gray-500 mt-2">Voeg {missing[0]} toe voor betere matches.</p>}
            </div>
          </div>
        </div>

        {status && <p className="text-sm text-red-600" role="alert">{status}</p>}

        {draft ? (
          <form
            onSubmit={async e => {
              e.preventDefault()
              const { name, summary, location, max_travel_km, experience_level, remote_preference, salary_min, salary_max, linkedin_url } = draft
              if (await save({ name, summary, location, max_travel_km, experience_level, remote_preference, salary_min, salary_max, linkedin_url })) setDraft(null)
            }}
            className={`${CARD} space-y-4`}
          >
            {text('Naam', 'name')}
            <label className="block text-sm text-gray-500">
              Over mij
              <textarea value={draft.summary ?? ''} onChange={e => set({ summary: e.target.value })} className={`${FIELD} !rounded-3xl h-28`} />
            </label>
            {text('Woonplaats', 'location')}
            <label className="block text-sm text-gray-500">
              Maximale reisafstand: <b className="text-gray-900">{draft.max_travel_km ?? 50} km</b>
              <input type="range" min="5" max="150" step="5" value={draft.max_travel_km ?? 50} onChange={e => set({ max_travel_km: Number(e.target.value) })} className="mt-2 w-full accent-black" />
            </label>
            <div className="grid grid-cols-2 gap-4">
              {([['experience_level', 'Ervaring', LEVEL_LABEL], ['remote_preference', 'Werkwijze', REMOTE_LABEL]] as const).map(([key, label, options]) => (
                <label key={key} className="block text-sm text-gray-500">
                  {label}
                  <select value={draft[key]} onChange={e => set({ [key]: e.target.value })} className={FIELD}>
                    {Object.entries(options).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                  </select>
                </label>
              ))}
              {([['salary_min', 'Salaris min (p/m)'], ['salary_max', 'Salaris max (p/m)']] as const).map(([key, label]) => (
                <label key={key} className="block text-sm text-gray-500">
                  {label}
                  <input type="number" min="0" value={draft[key] ?? ''} onChange={e => set({ [key]: num(e.target.value) })} className={FIELD} />
                </label>
              ))}
            </div>
            {text('LinkedIn URL', 'linkedin_url', 'url')}
            <div className="flex gap-3">
              <button type="button" onClick={() => setDraft(null)} className="flex-1 bg-gray-100 py-3 rounded-full font-medium">Annuleren</button>
              <button className="flex-1 bg-black text-white py-3 rounded-full font-medium">Opslaan</button>
            </div>
          </form>
        ) : (
          <>
            <div className={CARD}>
              <h3 className="font-semibold mb-2">Over mij</h3>
              <p className="text-gray-600 whitespace-pre-line">{profile.summary || 'Nog niets ingevuld.'}</p>
            </div>
            <div className={CARD}>
              <h3 className="font-semibold mb-3">Details</h3>
              <div className="space-y-3">
                {[
                  ['Woonplaats', profile.location || '-'],
                  ['Reisafstand', `maximaal ${profile.max_travel_km ?? 50} km`],
                  ['Ervaring', LEVEL_LABEL[profile.experience_level]],
                  ['Werkwijze', REMOTE_LABEL[profile.remote_preference]],
                  ['Salaris', salaryText(profile.salary_min, profile.salary_max)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <span className="text-gray-500">{label}</span>
                    <span className="text-right">{value}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => setDraft(profile)} className="mt-4 w-full bg-black text-white rounded-full py-3 font-medium">Profiel bewerken</button>
            </div>
          </>
        )}

        <div className={CARD}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold">CV</h3>
            {profile.cv_url && <button onClick={() => openCv(profile.cv_url!)} className="text-sm underline">Openen</button>}
          </div>
          <CvUpload
            name={profile.cv_url ? profile.cv_url.replace(/^local:/, '').split('/').pop()! : ''}
            onFile={async file => {
              try {
                await save({ cv_url: await uploadCv(session!.userId, file) })
              } catch (e) {
                setStatus((e as Error).message)
              }
            }}
          />
        </div>

        <div className={CARD}>
          <h3 className="font-semibold mb-3">Skills</h3>
          <div className="flex flex-wrap gap-2">
            {skills.map(s => (
              <button key={s} onClick={() => save({ skills: skills.filter(x => x !== s) })} aria-label={`${s} verwijderen`} className="bg-gray-100 px-3 py-1.5 rounded-full text-sm">
                {s} <span className="text-gray-400">×</span>
              </button>
            ))}
          </div>
          <form onSubmit={addSkill} className="mt-3 flex gap-2">
            <input value={skill} onChange={e => setSkill(e.target.value)} placeholder="Skill toevoegen" aria-label="Skill toevoegen" className="flex-1 min-w-0 border border-dashed rounded-full px-4 py-1.5 text-sm" />
            <button className="bg-black text-white px-4 rounded-full text-sm font-medium">+ Toevoegen</button>
          </form>
        </div>

        <div className={CARD}>
          <h3 className="font-semibold mb-3">Statistieken</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            {[['Gereageerd', stats.swipes], ['Matches', stats.matches], ['Gesprekken', stats.chats]].map(([label, value]) => (
              <div key={label}>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-sm text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
