'use client'

import { useRouter } from 'next/navigation'
import { enterDemo } from '@/lib/supabase/demo'

export default function DemoEntry() {
  const router = useRouter()
  const open = (role: 'candidate' | 'company') => {
    enterDemo(role)
    router.push(role === 'company' ? '/dashboard' : '/home')
  }

  return (
    <p className="text-sm text-gray-500">
      Demo direct bekijken: <button onClick={() => open('candidate')} className="font-medium text-black underline">de app</button> of{' '}
      <button onClick={() => open('company')} className="font-medium text-black underline">het dashboard</button>
    </p>
  )
}
