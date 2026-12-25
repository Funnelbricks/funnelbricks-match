'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  ['/dashboard', '🏠', 'Overzicht'],
  ['/dashboard/vacancies', '💼', 'Vacatures'],
  ['/dashboard/candidates', '👥', 'Kandidaten'],
  ['/matches', '💬', 'Berichten'],
  ['/dashboard/analytics', '📊', 'Analytics'],
  ['/dashboard/settings', '⚙️', 'Instellingen'],
] as const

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
      <aside className="w-56 shrink-0 bg-white border-r h-dvh sticky top-0 p-4 hidden md:flex flex-col">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center text-white font-bold">J</div>
          <span className="font-semibold">JobMatch</span>
        </div>
        <nav className="space-y-1 flex-1">
          {NAV.map(([href, icon, label]) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${active(href) ? 'bg-purple-50 text-purple-700 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <span aria-hidden>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t pt-4 flex items-center gap-3 px-2">
          <div className="w-8 h-8 shrink-0 bg-gray-200 rounded-full" />
          <div className="text-sm min-w-0">
            <p className="font-medium truncate">{company}</p>
            <p className="text-gray-500 text-xs">Recruiter</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 md:p-6 pb-24 md:pb-6">
        <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="text-gray-500 text-sm">{subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
        {error && <p className="mb-4 text-red-600 text-sm" role="alert">{error}</p>}
        {children}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t flex justify-around py-2 z-20">
        {NAV.map(([href, icon, label]) => (
          <Link key={href} href={href} className={`flex flex-col items-center min-w-0 ${active(href) ? 'text-purple-700' : 'text-gray-400'}`}>
            <span className="text-lg" aria-hidden>{icon}</span>
            <span className="text-[10px]">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
