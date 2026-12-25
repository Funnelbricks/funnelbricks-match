'use client'

import { createClient, DEMO } from '@/lib/supabase/client'

// Providers that are switched on in Supabase, e.g. "google,azure,apple"
const ENABLED = (process.env.NEXT_PUBLIC_OAUTH ?? '').split(',')

const PROVIDERS = [
  ['google', 'Google', <svg key="g" viewBox="0 0 24 24" className="w-5 h-5" aria-hidden><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 01-2.2 3.3v2.8h3.6c2.1-2 3.3-4.800 3.3-8.1z" /><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.600l-3.600-2.800c-1 .700-2.200 1.100-3.700 1.100-2.900 0-5.300-1.900-6.200-4.500H2.100v2.800A11 11 0 0012 23z" /><path fill="#FBBC05" d="M5.800 14.200a6.600 6.600 0 010-4.300V7H2.100a11 11 0 000 10z" /><path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.600l3.200-3.100A11 11 0 002.100 7l3.700 2.900C6.700 7.300 9.100 5.400 12 5.400z" /></svg>],
  ['azure', 'Microsoft', <svg key="m" viewBox="0 0 22 22" className="w-5 h-5" aria-hidden><path fill="#F25022" d="M0 0h10v10H0z" /><path fill="#7FBA00" d="M12 0h10v10H12z" /><path fill="#00A4EF" d="M0 12h10v10H0z" /><path fill="#FFB900" d="M12 12h10v10H12z" /></svg>],
  ['apple', 'Apple', <svg key="a" viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden><path d="M16.400 12.700c0-2.400 2-3.500 2.100-3.600-1.100-1.700-2.900-1.900-3.500-1.900-1.500-.2-2.900.9-3.600.9s-1.900-.9-3.100-.800c-1.600 0-3.100.900-3.900 2.400-1.700 2.900-.400 7.200 1.200 9.600.8 1.100 1.700 2.400 3 2.400 1.200-.1 1.600-.8 3.100-.8s1.800.8 3.100.8 2.100-1.200 2.900-2.300c.900-1.300 1.300-2.600 1.300-2.700-.1 0-2.600-1-2.600-4zM14 5.600c.700-.8 1.100-1.900 1-3.100-1 0-2.200.700-2.900 1.500-.6.7-1.2 1.900-1 3 1.100.1 2.200-.6 2.900-1.4z" /></svg>],
] as const

export default function AuthProviders({ onDemo, onError }: { onDemo: () => void; onError: (message: string) => void }) {
  async function start(provider: 'google' | 'azure' | 'apple', label: string) {
    if (DEMO) return onDemo()
    if (!ENABLED.includes(provider)) return onError(`Inloggen met ${label} staat nog niet aan. Gebruik je e-mailadres.`)
    const { data, error } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/onboarding/`,
        scopes: provider === 'azure' ? 'email' : undefined,
        skipBrowserRedirect: true,
      },
    })
    if (error) return onError(error.message)
    // Providers refuse to load inside the desktop phone frame
    window.top!.location.assign(data.url)
  }

  return (
    <div className="space-y-2.5">
      {PROVIDERS.map(([id, label, icon], i) => (
        <button
          key={id}
          type="button"
          onClick={() => start(id, label)}
          style={{ '--step': i } as React.CSSProperties}
          className="rise flex w-full items-center justify-center gap-3 rounded-full bg-white py-3.5 font-medium shadow-sm transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          {icon} Doorgaan met {label}
        </button>
      ))}
    </div>
  )
}
