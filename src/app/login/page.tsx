'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import AuthProviders from '@/components/AuthProviders'
import Icon from '@/components/Icon'
import Logo from '@/components/Logo'
import { homeFor } from '@/lib/session'
import { createClient, DEMO } from '@/lib/supabase/client'
import { enterDemo } from '@/lib/supabase/demo'

const FIELD = 'w-full rounded-full bg-white border px-5 py-3.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-black'
const delay = (step: number) => ({ '--step': step }) as React.CSSProperties

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'candidate' | 'company'>('candidate')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function demo() {
    enterDemo(role)
    router.push(role === 'company' ? '/dashboard' : '/home')
  }

  async function login(e: React.FormEvent) {
    e.preventDefault()
    if (DEMO) return demo()
    setLoading(true)
    setError('')
    const { data, error } = await createClient().auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message === 'Invalid login credentials' ? 'E-mailadres of wachtwoord klopt niet.' : error.message)
      setLoading(false)
    } else router.push(await homeFor(data.user.id))
  }

  return (
    <div className="min-h-dvh flex flex-col max-w-lg mx-auto px-5 pt-4 pb-6">
      <header className="flex items-center h-11 mb-8">
        <Link href="/" aria-label="Terug naar start" className="w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center">
          <Icon name="back" />
        </Link>
      </header>

      <div className="slide-next space-y-5">
        <div className="rise flex justify-center">
          <Logo size="w-16 h-16" name={false} />
        </div>
        <div className="text-center">
          <h1 className="rise text-3xl font-semibold tracking-tight" style={delay(1)}>Welkom terug</h1>
          <p className="rise mt-2 text-gray-500" style={delay(2)}>Log in en ga verder waar je was.</p>
        </div>

        {DEMO && (
          <div className="rise flex rounded-full bg-white p-1 shadow-sm" style={delay(3)} role="group" aria-label="Demo als">
            {([['candidate', 'Werkzoeker'], ['company', 'Recruiter']] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={`flex-1 rounded-full py-2.5 text-sm font-medium transition-all duration-300 ${role === value ? 'bg-black text-white' : 'text-gray-500'}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <AuthProviders onDemo={demo} onError={setError} />

        <div className="rise flex items-center gap-3 text-sm text-gray-500" style={delay(3)}>
          <span className="h-px flex-1 bg-gray-200" /> of met e-mail <span className="h-px flex-1 bg-gray-200" />
        </div>

        <form onSubmit={login} noValidate={DEMO} className="rise space-y-3" style={delay(4)}>
          <input type="email" required autoComplete="email" placeholder="jij@voorbeeld.nl" aria-label="E-mailadres" value={email} onChange={e => setEmail(e.target.value)} className={FIELD} />
          <input type="password" required autoComplete="current-password" placeholder="Wachtwoord" aria-label="Wachtwoord" value={password} onChange={e => setPassword(e.target.value)} className={FIELD} />
          <button disabled={loading} className="w-full rounded-full bg-black py-4 font-medium text-white transition active:scale-95 disabled:opacity-60">{loading ? 'Bezig...' : 'Inloggen'}</button>
        </form>

        {error && <p className="text-sm text-red-700 text-center" role="alert">{error}</p>}
        <p className="rise text-center text-sm text-gray-500" style={delay(5)}>
          Nog geen account? <Link href="/onboarding" className="font-medium text-black underline">Begin hier</Link>
        </p>
        {DEMO && <p className="text-center text-xs text-gray-500">Demo: elke knop logt je in met voorbeelddata.</p>}
      </div>
    </div>
  )
}
