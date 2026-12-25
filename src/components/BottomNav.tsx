'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function BottomNav() {
  const pathname = usePathname()
  if (!['/swipe', '/profile', '/settings'].some(p => pathname.startsWith(p))) return null

  const item = (href: string, icon: string, label: string) => (
    <Link href={href} className={`flex flex-col items-center p-2 ${pathname.startsWith(href) ? 'text-black' : 'text-gray-400'}`}>
      <span className="text-xl" aria-hidden>{icon}</span>
      <span className="text-xs">{label}</span>
    </Link>
  )

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around py-2 z-20">
      {item('/swipe', '🔥', 'Ontdek')}
      {item('/matches', '💬', 'Matches')}
      {item('/profile', '👤', 'Profiel')}
    </nav>
  )
}
