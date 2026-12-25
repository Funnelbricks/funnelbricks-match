'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function DemoBanner() {
  const path = usePathname().replace(/\/$/, '')
  if (['', '/onboarding', '/login', '/home', '/job', '/followup', '/matches', '/chat'].includes(path)) return null
  return (
    <Link href="/" className="fixed top-0 left-1/2 -translate-x-1/2 z-50 rounded-b-lg bg-gray-800 px-3 text-[11px] text-white whitespace-nowrap">
      Demo · wissel van rol
    </Link>
  )
}
