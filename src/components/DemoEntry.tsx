'use client'

import { useRouter } from 'next/navigation'
import { enterDemo } from '@/lib/supabase/demo'

export default function DemoEntry() {
  const router = useRouter()
  const open = (role: 'candidate' | 'company') => {
    enterDemo(role)
    router.push(role === 'company' ? '/dashboard' : '/swipe')
  }

  return (
    <div className="space-y-3">
      <button onClick={() => open('candidate')} className="w-full bg-black text-white py-3 rounded-xl font-medium">
        Bekijk de app (kandidaat)
      </button>
      <button onClick={() => open('company')} className="w-full bg-orange-500 text-white py-3 rounded-xl font-medium">
        Bekijk het bedrijfsdashboard
      </button>
      <p className="text-sm text-gray-500">Demo met voorbeelddata, alleen in jouw browser.</p>
    </div>
  )
}
