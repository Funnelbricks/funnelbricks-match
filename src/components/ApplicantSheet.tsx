'use client'

import Link from 'next/link'
import { useState } from 'react'
import ScoreBreakdown from '@/components/ScoreBreakdown'
import Sheet from '@/components/Sheet'
import type { Applicant } from '@/lib/company'
import { LEVEL_LABEL, REMOTE_LABEL, STAGES, ago, salaryText } from '@/lib/types'

interface Props {
  applicant: Applicant
  onClose: () => void
  onStage: (status: string) => void
  onNote: (note: string) => Promise<boolean>
}

export default function ApplicantSheet({ applicant: a, onClose, onStage, onNote }: Props) {
  const [note, setNote] = useState(a.note)
  const [saved, setSaved] = useState(false)
  const c = a.candidate

  return (
    <Sheet title={c.name} onClose={onClose}>
      <div>
        <p className="text-gray-500">{a.vacancy.title} · match {ago(a.matched_at)} geleden</p>
        <p className="text-sm text-gray-500 mt-1">
          📍 {c.location || 'Onbekend'} · {LEVEL_LABEL[c.experience_level]} · {REMOTE_LABEL[c.remote_preference]} · {salaryText(c.salary_min, c.salary_max)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STAGES.map(([value, label]) => (
          <button
            key={value}
            onClick={() => onStage(value)}
            aria-pressed={a.status === value}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${a.status === value ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <Link href={`/chat?id=${a.id}`} className="block text-center bg-purple-600 text-white py-3 rounded-xl font-medium">
        Stuur bericht{a.messages.length ? ` (${a.messages.length})` : ''}
      </Link>

      <div>
        <h3 className="font-semibold mb-2">Match <span className="text-purple-600">{a.detail.score}%</span></h3>
        <ScoreBreakdown detail={a.detail} accent="bg-purple-600" />
        <ul className="mt-3 text-sm text-gray-600 list-disc pl-5">
          {a.detail.explanation.map(line => <li key={line}>{line}</li>)}
        </ul>
      </div>

      {c.summary && (
        <div>
          <h3 className="font-semibold mb-1">Over {c.name.split(' ')[0]}</h3>
          <p className="text-gray-600 whitespace-pre-line">{c.summary}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {(c.skills ?? []).map(s => <span key={s} className="bg-gray-100 px-3 py-1.5 rounded-full text-sm">{s}</span>)}
      </div>
      {/* Candidate-supplied URLs: only http(s), never javascript: */}
      <div className="flex gap-4 text-sm text-purple-600">
        {/^https?:\/\//.test(c.linkedin_url ?? '') && <a href={c.linkedin_url!} target="_blank" rel="noreferrer">LinkedIn →</a>}
        {/^https?:\/\//.test(c.cv_url ?? '') && <a href={c.cv_url!} target="_blank" rel="noreferrer">CV →</a>}
      </div>

      <div>
        <label className="block font-semibold mb-1" htmlFor="note">Notitie <span className="font-normal text-sm text-gray-500">(alleen voor je team)</span></label>
        <textarea id="note" value={note} onChange={e => { setNote(e.target.value); setSaved(false) }} className="w-full border rounded-lg px-3 py-2 h-24" />
        <button onClick={async () => setSaved(await onNote(note))} className="mt-2 px-4 py-2 rounded-lg bg-gray-100 text-sm font-medium">
          {saved ? 'Opgeslagen ✓' : 'Notitie opslaan'}
        </button>
      </div>
    </Sheet>
  )
}
