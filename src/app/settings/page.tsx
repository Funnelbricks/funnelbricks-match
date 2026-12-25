'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'

export default function SettingsPage() {
  const session = useSession()
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await createClient().auth.updateUser({ password })
    setStatus(error ? error.message : 'Wachtwoord gewijzigd ✓')
    if (!error) setPassword('')
  }

  async function logout() {
    await createClient().auth.signOut()
    router.replace('/')
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white border-b p-4 flex items-center gap-3">
        <Link href={session?.isCompany ? '/dashboard' : '/profile'} aria-label="Terug" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">Instellingen</h1>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <form onSubmit={changePassword} className="bg-white rounded-xl border p-6 space-y-3">
          <p className="text-sm text-gray-500">{session?.email}</p>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Nieuw wachtwoord"
            aria-label="Nieuw wachtwoord"
            minLength={6}
            required
            className="w-full border border-gray-200 rounded-lg px-3 py-2"
          />
          <button className="bg-black text-white px-4 py-2 rounded-lg text-sm font-medium">Wachtwoord wijzigen</button>
          {status && <p className="text-sm text-gray-600" role="status">{status}</p>}
        </form>

        <button onClick={logout} className="w-full bg-gray-100 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-200">
          Uitloggen
        </button>
      </div>
    </div>
  )
}
