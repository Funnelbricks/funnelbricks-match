'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function OnboardingPage() {
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState('')
  const [role, setRole] = useState<'candidate' | 'company'>('candidate')
  const [loading, setLoading] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  // Haal gegevens op uit OIDC (Google / LinkedIn)
  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.replace('/login')
      if (user) {
        // Gegevens uit OIDC ID Token
        const meta = user.user_metadata
        setName(meta.full_name || meta.name || '')
        setPhoto(meta.avatar_url || meta.picture || '')
      }
    }
    loadUser()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return router.replace('/login')

    let failed
    if (role === 'candidate') {
      ({ error: failed } = await supabase
        .from('candidates')
        .upsert({ user_id: user.id, name, photo_url: photo || null }, { onConflict: 'user_id' }))
    } else {
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert({ name: companyName, created_by: user.id })
        .select()
        .single()
      failed = companyError
      if (company) {
        ({ error: failed } = await supabase
          .from('company_members')
          .insert({ company_id: company.id, user_id: user.id, role: 'company_admin' }))
      }
    }

    if (!failed) {
      ({ error: failed } = await supabase
        .from('users')
        .update({ role: role === 'candidate' ? 'candidate' : 'company_admin', onboarding_completed: true })
        .eq('id', user.id))
    }
    if (failed) {
      setError(failed.message)
      setLoading(false)
      return
    }
    router.push(role === 'candidate' ? '/profile' : '/dashboard')
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="w-full max-w-md space-y-6 bg-white p-8 rounded-2xl shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Welkom</h1>
          <p className="text-gray-500 mt-1">Vertel ons wie je bent</p>
        </div>

        {/* Profielfoto vanuit OIDC */}
        {photo && (
          <div className="flex justify-center">
            <img 
              src={photo} 
              alt="Profielfoto" 
              className="w-20 h-20 rounded-full object-cover"
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Naam (vooraf ingevuld vanuit Google/LinkedIn) */}
          <div>
            <label className="text-sm font-medium text-gray-700">Naam</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3"
              required
            />
          </div>

          {/* Rol keuze */}
          <div>
            <label className="text-sm font-medium text-gray-700">Ik ben</label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('candidate')}
                className={`py-3 rounded-xl border font-medium ${
                  role === 'candidate' 
                    ? 'bg-black text-white border-black' 
                    : 'border-gray-200'
                }`}
              >
                Op zoek naar werk
              </button>
              <button
                type="button"
                onClick={() => setRole('company')}
                className={`py-3 rounded-xl border font-medium ${
                  role === 'company' 
                    ? 'bg-black text-white border-black' 
                    : 'border-gray-200'
                }`}
              >
                Een bedrijf
              </button>
            </div>
          </div>

          {role === 'company' && (
            <div>
              <label className="text-sm font-medium text-gray-700">Bedrijfsnaam</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3"
                required
              />
            </div>
          )}

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-3 rounded-full font-medium disabled:opacity-50"
          >
            {loading ? 'Bezig...' : 'Doorgaan'}
          </button>
        </form>
      </div>
    </main>
  )
}
