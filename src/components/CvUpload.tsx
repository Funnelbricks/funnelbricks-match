'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import { cvProblem } from '@/lib/cv'

export default function CvUpload({ name, onFile }: { name: string; onFile: (file: File) => void }) {
  const [over, setOver] = useState(false)
  const [problem, setProblem] = useState('')

  function take(file?: File) {
    if (!file) return
    const issue = cvProblem(file)
    setProblem(issue)
    if (!issue) onFile(file)
  }

  return (
    <div>
      <label
        onDragOver={e => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={e => {
          e.preventDefault()
          setOver(false)
          take(e.dataTransfer.files[0])
        }}
        className={`card block cursor-pointer border-2 border-dashed p-6 text-center transition has-focus-visible:ring-2 has-focus-visible:ring-black ${over ? 'scale-[1.03] !border-green-500' : ''}`}
      >
        <input type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={e => take(e.target.files?.[0])} />
        {name ? (
          <span key={name} className="burst block">
            <span className="mx-auto mb-3 flex w-14 h-14 items-center justify-center rounded-full bg-black text-white">
              <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path className="draw" pathLength="1" d="M5 12l5 5 9-10" />
              </svg>
            </span>
            <span className="block font-medium break-all">{name}</span>
            <span className="block text-sm text-gray-500 mt-1">Tik om een ander bestand te kiezen</span>
          </span>
        ) : (
          <span className="block">
            <span className="float mx-auto mb-3 flex w-14 h-14 items-center justify-center rounded-full bg-gradient-to-br from-[#f6a08f] to-[#8f78e0] text-white">
              <Icon name="upload" className="w-6 h-6" />
            </span>
            <span className="block font-medium">Sleep je CV hierheen of tik om te kiezen</span>
            <span className="block text-sm text-gray-500 mt-1">PDF of Word, maximaal 5 MB</span>
          </span>
        )}
      </label>
      {problem && <p className="mt-2 text-sm text-red-700" role="alert">{problem}</p>}
    </div>
  )
}
