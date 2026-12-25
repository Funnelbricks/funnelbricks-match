'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'

export function FloatingNav({ items, className = '' }: { items: [string, IconName, string][]; className?: string }) {
  const path = usePathname().replace(/\/$/, '')
  return (
    <nav className={`fixed bottom-3 inset-x-0 z-20 flex justify-center px-3 ${className}`}>
      <div className="flex items-center gap-1 p-1.5 rounded-full bg-white/90 backdrop-blur shadow-[0_10px_30px_-10px_rgb(20_18_12/0.3)]">
        {items.map(([href, icon, label]) => {
          const active = href === '/dashboard' ? path === href : path.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={`h-11 rounded-full flex items-center justify-center gap-2 text-sm font-medium transition-all ${active ? 'bg-black text-white px-4' : 'w-11 text-gray-500'}`}
            >
              <Icon name={icon} />
              {active && label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/** Global on the candidate pages; /matches renders it itself because companies use that page too. */
export default function BottomNav({ force = false }: { force?: boolean }) {
  const pathname = usePathname()
  if (!force && !['/home', '/swipe', '/profile'].some(p => pathname.startsWith(p))) return null
  return (
    <FloatingNav
      items={[
        ['/home', 'home', 'Start'],
        ['/swipe', 'spark', 'Ontdek'],
        ['/matches', 'chat', 'Matches'],
        ['/profile', 'user', 'Profiel'],
      ]}
    />
  )
}
