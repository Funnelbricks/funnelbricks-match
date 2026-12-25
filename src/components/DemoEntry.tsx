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
    <div className="space-y-3">
      <button onClick={() => open('candidate')} className="w-full bg-black text-white py-3.5 rounded-full font-medium">
        Bekijk de app (kandidaat)
      </button>
      <button onClick={() => open('company')} className="card w-full !rounded-full py-3.5 font-medium">
        Bekijk het bedrijfsdashboard
      </button>
      <p className="text-sm text-gray-500">Demo met voorbeelddata, alleen in jouw browser.</p>
    </div>
  )
}
