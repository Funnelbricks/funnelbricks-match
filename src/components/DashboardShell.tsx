'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FloatingNav } from '@/components/BottomNav'
import Icon, { type IconName } from '@/components/Icon'
import Logo from '@/components/Logo'

const NAV: [string, IconName, string][] = [
  ['/dashboard', 'home', 'Overzicht'],
  ['/dashboard/vacancies', 'case', 'Vacatures'],
  ['/dashboard/candidates', 'people', 'Kandidaten'],
  ['/matches', 'chat', 'Berichten'],
  ['/dashboard/analytics', 'chart', 'Analytics'],
  ['/dashboard/settings', 'gear', 'Instellingen'],
]

interface Props {
  title: string
  subtitle: string
  company?: string
  error?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

export default function DashboardShell({ title, subtitle, company, error, actions, children }: Props) {
  const path = usePathname().replace(/\/$/, '')
  const active = (href: string) => (href === '/dashboard' ? path === href : path.startsWith(href))

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      <aside className="card w-56 shrink-0 h-[calc(100dvh-1.5rem)] sticky top-3 ml-3 p-4 hidden md:flex flex-col">
        <div className="mb-8 px-1">
          <Logo />
        </div>
        <nav className="space-y-1 flex-1">
          {NAV.map(([href, icon, label]) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-full text-sm ${active(href) ? 'bg-black text-white font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Icon name={icon} className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t pt-4 flex items-center gap-3 px-2">
          <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-[#f6a08f] to-[#8f78e0]" />
          <div className="text-sm min-w-0">
            <p className="font-medium truncate">{company}</p>
            <p className="text-gray-500 text-xs">Recruiter</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 md:p-6 pb-28 md:pb-6">
        <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-gray-500 text-sm">{subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
        {error && <p className="mb-4 text-red-600 text-sm" role="alert">{error}</p>}
        {children}
      </main>

      <FloatingNav items={NAV} className="md:hidden" />
    </div>
  )
}
