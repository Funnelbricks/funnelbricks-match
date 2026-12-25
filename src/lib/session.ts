'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export interface Session {
  userId: string
  email: string
  isCompany: boolean
  candidateId: string | null
  companyId: string | null
}

export async function homeFor(userId: string) {
  const { data } = await createClient().from('users').select('role, onboarding_completed').eq('id', userId).single()
  if (!data?.onboarding_completed) return '/onboarding'
  return data.role === 'candidate' ? '/home' : '/dashboard'
}

/** Loads the logged-in user; redirects to login/onboarding/own home when the page is not for them. */
export function useSession(need: 'candidate' | 'company' | 'any' = 'any') {
  const router = useRouter()
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.replace('/login')

      const [{ data: candidate }, { data: member }] = await Promise.all([
        supabase.from('candidates').select('id').eq('user_id', user.id).maybeSingle(),
        supabase.from('company_members').select('company_id').eq('user_id', user.id).limit(1).maybeSingle(),
      ])
      if (!candidate && !member) return router.replace('/onboarding')
      const isCompany = !!member
      localStorage.setItem('workstr-role', isCompany ? 'company' : 'candidate')
      if (need === 'company' && !isCompany) return router.replace('/home')
      if (need === 'candidate' && !candidate) return router.replace('/dashboard')

      setSession({
        userId: user.id,
        email: user.email ?? '',
        isCompany,
        candidateId: candidate?.id ?? null,
        companyId: member?.company_id ?? null,
      })
    }
    load()
  }, [need, router])

  return session
}
