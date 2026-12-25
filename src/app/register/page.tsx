'use client'

import Link from 'next/link'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import AuthProviders from '@/components/AuthProviders'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/onboarding/`,
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    // With e-mail confirmation off Supabase returns a session right away
    if (data.session) router.push('/onboarding')
    else setSuccess(true)
  }

  if (success) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">Check je email</h1>
          <p className="text-gray-600">We hebben een bevestigingslink gestuurd.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="w-full max-w-md space-y-6 bg-white p-8 rounded-2xl shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Account aanmaken</h1>
          <p className="text-gray-500 mt-1">Begin met swipen</p>
        </div>

        {/* Google/LinkedIn only once the providers are switched on in Supabase */}
        {process.env.NEXT_PUBLIC_OAUTH === '1' && <AuthProviders />}

        <form onSubmit={handleRegister} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3"
            required
          />
          <input
            type="password"
            placeholder="Wachtwoord"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3"
            required
            minLength={6}
          />

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-3 rounded-full font-medium disabled:opacity-50"
          >
            {loading ? 'Bezig...' : 'Account aanmaken'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500">
          Al een account?{' '}
          <Link href="/login" className="text-black font-medium underline">
            Inloggen
          </Link>
        </p>
      </div>
    </main>
  )
}
