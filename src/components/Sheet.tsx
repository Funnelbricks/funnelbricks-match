'use client'

import { useEffect, useRef } from 'react'

/** Bottom sheet on phones, side panel on desktop. Native <dialog> gives focus trap and Escape. */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={e => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-0 mt-auto w-full max-w-none max-h-[88dvh] rounded-t-3xl md:mt-0 md:ml-auto md:h-dvh md:max-h-dvh md:w-[28rem] md:rounded-none md:rounded-l-2xl p-0 bg-white text-gray-900 backdrop:bg-black/40"
    >
      <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between z-10">
        <h2 className="font-bold text-lg">{title}</h2>
        <button onClick={onClose} aria-label="Sluiten" className="w-9 h-9 rounded-full bg-gray-100">✕</button>
      </div>
      <div className="p-5 space-y-5">{children}</div>
    </dialog>
  )
}
