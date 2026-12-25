'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'

export function FloatingNav({ items, className = '' }: { items: [string, IconName, string][]; className?: string }) {
  const path = usePathname().replace(/\/$/, '')
  return (
    <nav className={`fixed bottom-4 inset-x-0 z-20 flex justify-center px-3 pointer-events-none ${className}`}>
      <div className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-full bg-white/90 backdrop-blur shadow-[0_0_0_1px_rgb(20_18_12/0.06),0_14px_34px_-12px_rgb(20_18_12/0.35)]">
        {items.map(([href, icon, label]) => {
          const active = href === '/dashboard' ? path === href : path.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={`h-12 rounded-full flex items-center justify-center gap-2 text-[15px] font-medium transition-all duration-300 ${active ? 'bg-[#16110d] text-white px-5' : 'w-11 text-[#16110d]'}`}
            >
              <Icon name={icon} fill={icon === 'home' || icon === 'spark'} />
              {active && label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/** Global on the candidate tabs; /matches renders it itself because companies use that page too. */
export default function BottomNav({ force = false }: { force?: boolean }) {
  const pathname = usePathname()
  if (!force && !['/home', '/swipe', '/profile'].some(p => pathname.startsWith(p))) return null
  return (
    <FloatingNav
      items={[
        ['/home', 'home', 'Start'],
        ['/matches', 'chat', 'Matches'],
        ['/swipe', 'spark', 'Ontdek'],
        ['/profile', 'user', 'Profiel'],
      ]}
    />
  )
}
