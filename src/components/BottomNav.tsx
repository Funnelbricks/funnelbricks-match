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
              title={label}
              aria-current={active ? 'page' : undefined}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors duration-300 ${active ? 'bg-[#16110d] text-white' : 'text-[#16110d]'}`}
            >
              <Icon name={icon} fill={icon === 'home' || icon === 'spark'} />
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
  // Slim full-width tab bar, dark over the video feed
  const dark = pathname.startsWith('/swipe')
  return (
    <nav className={`fixed bottom-0 inset-x-0 z-20 mx-auto max-w-lg flex justify-around border-t pt-1 pb-3 ${dark ? 'border-white/10 bg-black text-white' : 'bg-white text-[#16110d]'}`}>
      {TABS.map(([href, icon, label]) => {
        const active = pathname.startsWith(href)
        return (
          <Link key={href} href={href} aria-label={label} title={label} aria-current={active ? 'page' : undefined} className={`w-14 h-10 flex items-center justify-center transition-opacity ${active ? '' : 'opacity-45'}`}>
            <Icon name={icon} fill={active} className="w-6 h-6" />
          </Link>
        )
      })}
    </nav>
  )
}

const TABS: [string, IconName, string][] = [
  ['/home', 'home', 'Start'],
  ['/swipe', 'spark', 'Ontdek'],
  ['/matches', 'chat', 'Matches'],
  ['/profile', 'user', 'Profiel'],
]
