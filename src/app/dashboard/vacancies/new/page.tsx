'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'
import { CONTRACT_LABEL, splitSkills } from '@/lib/types'

export default function NewVacancyPage() {
  const router = useRouter()
  const session = useSession('company')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    remote: 'hybrid',
    salaryMin: '',
    salaryMax: '',
    experience: 'medior',
    contract: 'vast',
    skills: '',
    mustHave: '',
    hook: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    setLoading(true)
    setError('')

    const mustHave = splitSkills(form.mustHave)
    const fields = {
      title: form.title,
      description: form.description,
      location: form.location || null,
      remote_type: form.remote,
      salary_min: form.salaryMin ? Number(form.salaryMin) : null,
      salary_max: form.salaryMax ? Number(form.salaryMax) : null,
      experience_level: form.experience,
      contract_type: form.contract,
      // must-haves only count when they are also in the skills list
      skills: [...new Set([...splitSkills(form.skills), ...mustHave])],
      must_have_skills: mustHave,
      hook: form.hook.trim() || null,
    }
    const { error } = await createClient().from('vacancies').insert({ ...fields, company_id: session.companyId, created_by: session.userId })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }
    // Videos and questions are added on the vacancy's own page
    router.push('/dashboard/vacancies')
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto p-6">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/dashboard/vacancies" className="text-2xl" aria-label="Terug">←</Link>
          <h1 className="text-2xl font-bold">Nieuwe vacature</h1>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium mb-1">Functietitel</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border border-gray-200 rounded-full px-4 py-2"
              placeholder="bijv. Senior Frontend Developer"
              required
            />
          </div>

          <label className="block text-sm font-medium">
            Openingszin over je video
            <input value={form.hook} maxLength={90} onChange={e => setForm({ ...form, hook: e.target.value })} className="mt-1 w-full border border-gray-200 rounded-full px-4 py-2 font-normal" placeholder="Zo ziet onze dinsdag eruit" />
          </label>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-1">Beschrijving</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-4 py-2 h-32"
              placeholder="Wat houdt de functie in?"
              required
            />
          </div>

          {/* Location + Remote */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Locatie</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full border border-gray-200 rounded-full px-4 py-2"
                placeholder="Amsterdam"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Werkwijze</label>
              <select
                value={form.remote}
                onChange={(e) => setForm({ ...form, remote: e.target.value })}
                className="w-full border border-gray-200 rounded-full px-4 py-2"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Op kantoor</option>
              </select>
            </div>
          </div>

          {/* Salary */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Salaris vanaf (verplicht, € per maand)</label>
              <input
                type="number"
                value={form.salaryMin}
                onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                className="w-full border border-gray-200 rounded-full px-4 py-2"
                placeholder="3500"
                required
                min="1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Salaris max</label>
              <input
                type="number"
                value={form.salaryMax}
                onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                className="w-full border border-gray-200 rounded-full px-4 py-2"
                placeholder="5000"
              />
            </div>
          </div>

          {/* Experience */}
          <div>
            <label className="block text-sm font-medium mb-1">Ervaringsniveau</label>
            <select
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              className="w-full border border-gray-200 rounded-full px-4 py-2"
            >
              <option value="junior">Junior</option>
              <option value="medior">Medior</option>
              <option value="senior">Senior</option>
            </select>
          </div>

          <label className="block text-sm font-medium">
            Contract
            <select value={form.contract} onChange={e => setForm({ ...form, contract: e.target.value })} className="mt-1 w-full border border-gray-200 rounded-full px-4 py-2 font-normal">
              {Object.entries(CONTRACT_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>

          {/* Skills */}
          <div>
            <label className="block text-sm font-medium mb-1">Skills (komma gescheiden)</label>
            <input
              type="text"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              className="w-full border border-gray-200 rounded-full px-4 py-2"
              placeholder="React, TypeScript, Next.js"
            />
          </div>

          {/* Must have */}
          <div>
            <label className="block text-sm font-medium mb-1">Must-have skills</label>
            <input
              type="text"
              value={form.mustHave}
              onChange={(e) => setForm({ ...form, mustHave: e.target.value })}
              className="w-full border border-gray-200 rounded-full px-4 py-2"
              placeholder="React, TypeScript"
            />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-3 rounded-full font-medium disabled:opacity-50"
          >
            {loading ? 'Bezig...' : 'Vacature plaatsen'}
          </button>
        </form>
      </div>
    </main>
  )
}
