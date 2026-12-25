'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'
import { splitSkills, type IdealRow } from '@/lib/types'

export default function IdealCandidatesPage() {
  const session = useSession('company')
  const [candidates, setCandidates] = useState<IdealRow[]>([])
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: '',
    skills: '',
    experienceLevel: 'medior',
  })

  useEffect(() => {
    if (!session?.companyId) return
    createClient()
      .from('ideal_candidates')
      .select('*')
      .eq('company_id', session.companyId)
      .order('created_at')
      .then(({ data, error }) => (error ? setError(error.message) : setCandidates(data)))
  }, [session])

  async function addCandidate(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    const { data, error } = await createClient()
      .from('ideal_candidates')
      .insert({
        company_id: session.companyId,
        name: form.name,
        skills: splitSkills(form.skills),
        experience_level: form.experienceLevel,
      })
      .select()
      .single()
    if (error) return setError(error.message)
    setCandidates([...candidates, data])
    setForm({ name: '', skills: '', experienceLevel: 'medior' })
    setShowForm(false)
  }

  async function removeCandidate(id: string) {
    const { error } = await createClient().from('ideal_candidates').delete().eq('id', id)
    if (error) return setError(error.message)
    setCandidates(candidates.filter(c => c.id !== id))
  }

  // Bereken gemeenschappelijke skills
  const allSkills = candidates.flatMap(c => c.skills.map(s => s.toLowerCase()))
  const skillCount: Record<string, number> = {}
  allSkills.forEach(s => { skillCount[s] = (skillCount[s] || 0) + 1 })
  const commonSkills = Object.entries(skillCount)
    .filter(([, count]) => count >= Math.ceil(candidates.length / 2))
    .map(([skill]) => skill)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Ideale Kandidaten</h1>
            <p className="text-gray-500 text-sm">
              Voeg 3-5 voorbeelden toe. De AI leert hiervan wat je zoekt.
            </p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700"
          >
            + Toevoegen
          </button>
        </div>

        <Link href="/dashboard" className="inline-block mb-4 text-sm text-gray-600">← Dashboard</Link>
        {error && <p className="text-red-500 mb-4">{error}</p>}

        {/* AI Insight */}
        {candidates.length >= 2 && (
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <span className="text-xl">✨</span>
              <div>
                <p className="font-medium text-purple-900">AI heeft geleerd</p>
                <p className="text-sm text-purple-700 mt-1">
                  Ideale kandidaat heeft: {commonSkills.length > 0 ? commonSkills.join(', ') : 'nog te weinig data'}
                </p>
                <p className="text-xs text-purple-600 mt-2">
                  Gebaseerd op {candidates.length} voorbeelden
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Candidates list */}
        <div className="space-y-3">
          {candidates.map((candidate) => (
            <div key={candidate.id} className="bg-white rounded-xl border p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium">{candidate.name}</h3>
                  <p className="text-sm text-gray-500 capitalize">{candidate.experience_level}</p>
                </div>
                <button
                  onClick={() => removeCandidate(candidate.id)}
                  className="text-gray-400 hover:text-red-500 text-sm"
                >
                  Verwijder
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {candidate.skills.map((skill) => (
                  <span
                    key={skill}
                    className={`text-xs px-2 py-1 rounded ${
                      commonSkills.includes(skill.toLowerCase())
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {skill}
                    {commonSkills.includes(skill.toLowerCase()) && ' ✓'}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {candidates.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>Nog geen ideale kandidaten</p>
            <p className="text-sm">Voeg voorbeelden toe om de AI te trainen</p>
          </div>
        )}

        {/* Add form modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h2 className="text-lg font-semibold mb-4">Ideale kandidaat toevoegen</h2>
              <form onSubmit={addCandidate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Naam</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="bijv. Lisa de Vries"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Skills (komma gescheiden)</label>
                  <input
                    type="text"
                    value={form.skills}
                    onChange={(e) => setForm({ ...form, skills: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="React, TypeScript, Next.js"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Ervaringsniveau</label>
                  <select
                    value={form.experienceLevel}
                    onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option value="junior">Junior</option>
                    <option value="medior">Medior</option>
                    <option value="senior">Senior</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 border rounded-lg py-2 text-sm"
                  >
                    Annuleren
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-purple-600 text-white rounded-lg py-2 text-sm font-medium"
                  >
                    Toevoegen
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Tips */}
        <div className="mt-8 bg-gray-100 rounded-xl p-4">
          <h3 className="font-medium text-sm mb-2">Tips</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Voeg 3-5 kandidaten toe voor betere resultaten</li>
            <li>• Skills die bij meerdere kandidaten voorkomen (paars) worden als belangrijk gezien</li>
            <li>• De AI gebruikt dit om nieuwe kandidaten te scoren</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
