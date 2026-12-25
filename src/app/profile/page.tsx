'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'
import { splitSkills, type CandidateRow } from '@/lib/types'

const FIELD = 'mt-1 w-full border border-gray-200 rounded-lg px-3 py-2'

export default function ProfilePage() {
  const session = useSession('candidate')
  const [profile, setProfile] = useState<CandidateRow | null>(null)
  const [skills, setSkills] = useState('')
  const [stats, setStats] = useState({ swipes: 0, matches: 0 })
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!session?.candidateId) return
    async function load(candidateId: string) {
      const supabase = createClient()
      const [me, swipes, matches] = await Promise.all([
        supabase.from('candidates').select('*').eq('id', candidateId).single(),
        supabase.from('swipes').select('*', { count: 'exact', head: true }).eq('candidate_id', candidateId),
        supabase.from('matches').select('*', { count: 'exact', head: true }).eq('candidate_id', candidateId),
      ])
      if (me.error) return setStatus(me.error.message)
      setProfile(me.data)
      setSkills((me.data.skills ?? []).join(', '))
      setStats({ swipes: swipes.count ?? 0, matches: matches.count ?? 0 })
    }
    load(session.candidateId)
  }, [session])

  if (!profile) return <p className="p-4 text-gray-500">{status || 'Laden...'}</p>

  const set = (patch: Partial<CandidateRow>) => setProfile({ ...profile, ...patch })
  const num = (v: string) => (v ? Math.max(0, Math.round(Number(v))) : null)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const { id, ...fields } = profile!
    setStatus('Opslaan...')
    const { error } = await createClient()
      .from('candidates')
      .update({ ...fields, skills: splitSkills(skills) })
      .eq('id', id)
    setStatus(error ? error.message : 'Opgeslagen ✓')
  }

  const text = (label: string, key: 'name' | 'location' | 'linkedin_url' | 'cv_url', type = 'text') => (
    <label className="block text-sm text-gray-500">
      {label}
      <input type={type} value={profile![key] ?? ''} onChange={e => set({ [key]: e.target.value })} required={key === 'name'} className={FIELD} />
    </label>
  )

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white border-b p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">Profiel</h1>
        <Link href="/settings" className="text-gray-500" aria-label="Instellingen">⚙️</Link>
      </header>

      <form onSubmit={save} className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-xl border p-6 grid grid-cols-2 gap-4 text-center">
          <div><p className="text-2xl font-bold">{stats.swipes}</p><p className="text-sm text-gray-500">Swipes</p></div>
          <div><p className="text-2xl font-bold">{stats.matches}</p><p className="text-sm text-gray-500">Matches</p></div>
        </div>

        <div className="bg-white rounded-xl border p-6 space-y-4">
          {text('Naam', 'name')}
          <label className="block text-sm text-gray-500">
            Over mij
            <textarea value={profile.summary ?? ''} onChange={e => set({ summary: e.target.value })} className={`${FIELD} h-24`} />
          </label>
          <label className="block text-sm text-gray-500">
            Skills (komma gescheiden)
            <input value={skills} onChange={e => setSkills(e.target.value)} placeholder="React, TypeScript" className={FIELD} />
          </label>
          {text('Locatie', 'location')}
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm text-gray-500">
              Ervaring
              <select value={profile.experience_level} onChange={e => set({ experience_level: e.target.value })} className={FIELD}>
                <option value="junior">Junior</option>
                <option value="medior">Medior</option>
                <option value="senior">Senior</option>
              </select>
            </label>
            <label className="block text-sm text-gray-500">
              Werkwijze
              <select value={profile.remote_preference} onChange={e => set({ remote_preference: e.target.value })} className={FIELD}>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybride</option>
                <option value="onsite">Op kantoor</option>
              </select>
            </label>
            <label className="block text-sm text-gray-500">
              Salaris min (p/m)
              <input type="number" min="0" value={profile.salary_min ?? ''} onChange={e => set({ salary_min: num(e.target.value) })} className={FIELD} />
            </label>
            <label className="block text-sm text-gray-500">
              Salaris max (p/m)
              <input type="number" min="0" value={profile.salary_max ?? ''} onChange={e => set({ salary_max: num(e.target.value) })} className={FIELD} />
            </label>
          </div>
          {text('LinkedIn URL', 'linkedin_url', 'url')}
          {text('Link naar je CV', 'cv_url', 'url')}
          <button className="w-full bg-black text-white py-3 rounded-lg font-medium">Opslaan</button>
          {status && <p className="text-sm text-gray-600" role="status">{status}</p>}
        </div>
      </form>
    </div>
  )
}
