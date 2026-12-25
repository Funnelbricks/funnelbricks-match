'use client'

import Link from 'next/link'
import { useState } from 'react'
import ApplicantSheet from '@/components/ApplicantSheet'
import DashboardShell from '@/components/DashboardShell'
import Ratios, { DropOff } from '@/components/Ratios'
import Wave, { Dial } from '@/components/Wave'
import { useCompany, type Applicant } from '@/lib/company'
import { STAGES, ago, greeting, initials } from '@/lib/types'

const color = (score: number) => (score >= 90 ? ['bg-green-500', 'text-green-600'] : score >= 70 ? ['bg-purple-500', 'text-purple-600'] : ['bg-gray-400', 'text-gray-500'])
const STAGE_LABEL: Record<string, string> = Object.fromEntries(STAGES)

export default function DashboardPage() {
  const { data, error, update, saveNote } = useCompany()
  const [days, setDays] = useState(30)
  const [vacancy, setVacancy] = useState('')
  const [openId, setOpenId] = useState('')
  const [now] = useState(() => Date.now())

  const all = data?.applicants ?? []
  const shown = all.filter(a => !vacancy || a.vacancy.id === vacancy)
  const within = (a: Applicant, from: number, to: number) => {
    const age = (now - Date.parse(a.matched_at)) / 864e5
    return age >= from && age < to
  }
  const stat = (label: string, test: (a: Applicant) => boolean) => {
    const value = all.filter(a => within(a, -1, days) && test(a)).length
    return { label, value, change: value - all.filter(a => within(a, days, days * 2) && test(a)).length }
  }
  const stats = [
    stat('Kandidaten', () => true),
    stat('Shortlist', a => a.status === 'shortlist'),
    stat('In gesprek', a => a.status === 'interview'),
    stat('Aangenomen', a => a.status === 'hired'),
  ]
  const strong = shown.filter(a => a.detail.score >= 90 && a.status !== 'rejected')
  const unanswered = all.filter(a => a.status !== 'rejected' && a.status !== 'hired' && !a.messages.length)
  const unread = all.filter(a => a.messages.some(m => m.sender_id === a.candidate.user_id && !m.read))
  const activity = all
    .flatMap(a => [
      { key: a.id, at: a.matched_at, id: a.id, text: `${a.candidate.name} matchte op ${a.vacancy.title}`, detail: `${a.detail.score}% match` },
      ...a.messages
        .filter(m => m.sender_id === a.candidate.user_id)
        .map(m => ({ key: m.id, at: m.created_at, id: a.id, text: `Bericht van ${a.candidate.name}`, detail: m.content })),
    ])
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6)
  const open = all.find(a => a.id === openId)

  return (
    <DashboardShell
      title="Recruitment Overzicht"
      subtitle="AI-powered matching voor slimmere beslissingen"
      company={data?.company.name}
      error={error}
      actions={
        <>
          <select value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Periode" className="border rounded-full px-3 py-2 text-sm bg-white">
            <option value={30}>Laatste 30 dagen</option>
            <option value={7}>Laatste 7 dagen</option>
            <option value={90}>Laatste 90 dagen</option>
          </select>
          <Link href="/dashboard/vacancies/new" className="bg-black text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-purple-700">+ Vacature</Link>
        </>
      }
    >
      {!data ? (
        <p className="text-gray-500">Laden...</p>
      ) : (
        <>
          <Wave
            className="mb-4"
            top={<div className="pt-6"><Dial value={stats[0].value} label={`kandidaten in ${days} dagen`} size="w-36 h-36" /></div>}
          >
            <p className="text-center text-xl font-medium">{greeting()}, {data.company.name}</p>
            <p className="text-center text-sm text-white/85">{unanswered.length ? `${unanswered.length} matches wachten op je eerste bericht` : 'Alle matches zijn beantwoord'}</p>
          </Wave>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {stats.map(s => (
              <Link key={s.label} href="/dashboard/candidates" className="card p-4 hover:shadow-sm">
                <p className="text-gray-500 text-sm">{s.label}</p>
                <div className="flex items-end justify-between mt-1">
                  <p className="text-2xl font-bold">{s.value}</p>
                  <span className={`text-sm ${s.change < 0 ? 'text-red-600' : 'text-teal-700'}`} title="t.o.v. vorige periode">{s.change > 0 ? '+' : ''}{s.change}</span>
                </div>
              </Link>
            ))}
          </div>

          <DropOff data={data} />
          <div className="mb-6">
            <Ratios data={data} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 card">
              <div className="p-4 border-b flex flex-wrap gap-3 justify-between items-center">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold">Top Kandidaten</h3>
                  <select value={vacancy} onChange={e => setVacancy(e.target.value)} aria-label="Vacature" className="text-sm border rounded-lg px-2 py-1 max-w-44">
                    <option value="">Alle vacatures</option>
                    {data.vacancies.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}
                  </select>
                </div>
                <div className="flex gap-2 text-xs">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full" /> 90%+</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-purple-500 rounded-full" /> 70-89%</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-gray-400 rounded-full" /> &lt;70%</span>
                </div>
              </div>
              <div className="divide-y">
                {shown.length === 0 && <p className="p-4 text-sm text-gray-500">Nog geen kandidaten. Zodra iemand naar rechts swipet zie je die hier.</p>}
                {shown.slice(0, 6).map(a => (
                  <button key={a.id} onClick={() => setOpenId(a.id)} className="w-full text-left p-4 flex items-center gap-3 hover:bg-gray-50">
                    <span className={`w-3 h-3 shrink-0 rounded-full ${color(a.detail.score)[0]}`} />
                    <span className="w-10 h-10 shrink-0 bg-gray-100 rounded-full flex items-center justify-center font-medium text-gray-600">{initials(a.candidate.name)}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium truncate">{a.candidate.name}</span>
                      <span className="block text-sm text-gray-500 truncate">{a.vacancy.title} · {STAGE_LABEL[a.status]}</span>
                    </span>
                    <span className="hidden lg:flex gap-1">
                      {(a.candidate.skills ?? []).slice(0, 2).map(s => <span key={s} className="text-xs bg-gray-100 px-2 py-1 rounded">{s}</span>)}
                    </span>
                    <span className={`font-semibold ${color(a.detail.score)[1]}`}>{a.detail.score}%</span>
                  </button>
                ))}
              </div>
              {shown.length > 6 && <Link href="/dashboard/candidates" className="block text-center text-sm text-purple-600 py-3 border-t">Bekijk alle {shown.length} kandidaten →</Link>}
            </div>

            <div className="card p-4 space-y-3 self-start">
              <h3 className="font-semibold"><span className="text-purple-600">✨</span> AI Inzichten</h3>
              <div className="bg-purple-50 rounded-lg p-4">
                <p className="font-medium text-purple-900">{strong.length} {strong.length === 1 ? 'kandidaat matcht' : 'kandidaten matchen'} 90%+</p>
                <p className="text-sm text-purple-700 mt-1">{strong[0] ? `Begin met ${strong[0].candidate.name} voor ${strong[0].vacancy.title}` : 'Voeg ideale kandidaten toe voor scherpere scores'}</p>
              </div>
              {unread.length > 0 && (
                <Link href="/matches" className="block bg-green-50 rounded-lg p-4 text-sm text-green-800 font-medium">💬 {unread.length} gesprek(ken) wachten op antwoord →</Link>
              )}
              {unanswered.length > 0 && (
                <button onClick={() => setOpenId(unanswered[0].id)} className="block w-full text-left bg-orange-50 rounded-lg p-4 text-sm text-orange-800">
                  <b>{unanswered.length}</b> matches zonder bericht. Start bij {unanswered[0].candidate.name} →
                </button>
              )}
              <Link href="/dashboard/ideal-candidates" className="block text-center text-sm text-purple-600 border border-purple-200 rounded-full py-2 hover:bg-purple-50">Ideale kandidaten instellen →</Link>
            </div>
          </div>

          <div className="mt-6 card">
            <div className="p-4 border-b"><h3 className="font-semibold">Recente activiteit</h3></div>
            <div className="divide-y">
              {activity.length === 0 && <p className="p-4 text-sm text-gray-500">Nog niets gebeurd.</p>}
              {activity.map(item => (
                <button key={item.key} onClick={() => setOpenId(item.id)} className="w-full text-left p-4 flex justify-between gap-3 hover:bg-gray-50">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.text}</span>
                    <span className="block text-xs text-gray-500 truncate">{item.detail}</span>
                  </span>
                  <span className="text-xs text-gray-400 whitespace-nowrap">{ago(item.at)}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      {open && <ApplicantSheet key={open.id} applicant={open} onClose={() => setOpenId('')} onStage={s => update('matches', open.id, { status: s })} onNote={n => saveNote(open.id, n)} />}
    </DashboardShell>
  )
}
