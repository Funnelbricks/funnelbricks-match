'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import Media from '@/components/Media'
import { MAX_MEDIA, isVideo, mediaProblem } from '@/lib/media'
import { removeMedia, uploadMedia } from '@/lib/media-store'

interface Props {
  companyId: string
  media: string[]
  onSave: (media: string[]) => Promise<boolean>
}

export default function MediaManager({ companyId, media, onSave }: Props) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  async function add(files: File[]) {
    const room = MAX_MEDIA - media.length
    const issue = files.map(mediaProblem).find(Boolean) ?? (files.length > room ? `Er passen nog ${room} bestanden bij.` : '')
    setProblem(issue)
    if (issue || !files.length) return
    setBusy(true)
    const added: string[] = []
    try {
      for (const file of files) added.push(await uploadMedia(companyId, file))
    } catch (e) {
      setProblem(`Uploaden is niet gelukt: ${(e as Error).message}`)
    }
    if (added.length) await onSave([...media, ...added])
    setBusy(false)
  }

  return (
    <section className="card p-6">
      <h2 className="text-lg font-semibold">Foto’s en video’s</h2>
      <p className="text-sm text-gray-500">Dit zien kandidaten schermvullend in hun feed. Maximaal {MAX_MEDIA}.</p>
      <ul className="mt-2 rounded-3xl bg-purple-50 px-4 py-3 text-sm space-y-0.5">
        <li>• Begin met een mens in beeld, niet met een logo</li>
        <li>• Film staand, 15 tot 30 seconden</li>
        <li>• Laat een collega zelf vertellen of gewoon aan het werk zien</li>
      </ul>
      <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
        {media.map((src, i) => (
          <div key={src} className="burst relative aspect-[9/16] overflow-hidden rounded-2xl bg-gray-100">
            <Media src={src} className="w-full h-full object-cover" />
            {isVideo(src) && <span className="absolute left-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">Video</span>}
            <button type="button" aria-label={`Bestand ${i + 1} verwijderen`} onClick={async () => (await onSave(media.filter(m => m !== src))) && removeMedia(src)} className="absolute right-1.5 top-1.5 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center">
              <Icon name="cross" className="w-4 h-4" />
            </button>
            {i === 0 ? (
              <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium">Eerste</span>
            ) : (
              <button type="button" aria-label={`Bestand ${i + 1} als eerste tonen`} onClick={() => onSave([src, ...media.filter(m => m !== src)])} className="absolute left-1.5 top-1.5 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center">
                <Icon name="star" className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
        {media.length < MAX_MEDIA && (
          <label className="aspect-[9/16] cursor-pointer rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center text-sm text-gray-500 hover:border-black has-focus-visible:ring-2 has-focus-visible:ring-black">
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" disabled={busy} className="sr-only" onChange={e => { add([...(e.target.files ?? [])]); e.target.value = '' }} />
            <Icon name="upload" />
            {busy ? 'Uploaden...' : 'Toevoegen'}
          </label>
        )}
      </div>
      {problem && <p className="mt-3 text-sm text-red-700" role="alert">{problem}</p>}
      {media.length === 0 && <p className="mt-3 text-sm text-orange-600">Nog niets toegevoegd: kandidaten zien nu een stockfoto.</p>}
    </section>
  )
}
