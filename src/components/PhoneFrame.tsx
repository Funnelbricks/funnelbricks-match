'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
// Pages companies also use; after the dashboard they stay full width
const SHARED = ['/matches', '/chat', '/settings']

/**
 * On a computer the candidate app runs inside a phone. It is an iframe of the same page, so dvh,
 * fixed navigation, sheets and dialogs behave exactly as on a real phone. Company pages stay desktop.
 */
export default function PhoneFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const [mode, setMode] = useState<{ src: string | null; scale: number }>()

  useEffect(() => {
    const embedded = window.self !== window.top
    // Phones have no scrollbars
    document.documentElement.classList.toggle('embedded', embedded)
    const company = path.startsWith('/dashboard')
    if (company) sessionStorage.setItem('company', '1')
    else if (!SHARED.some(p => path.startsWith(p))) sessionStorage.removeItem('company')
    // The dashboard opened from inside the phone takes over the whole window
    if (embedded && company) window.top!.location.href = window.location.href

    const decide = () => {
      const framed = !embedded && !company && !sessionStorage.getItem('company') && window.innerWidth >= 500 && window.innerHeight >= 500
      setMode(prev => ({
        // Keep the first address: the phone navigates on its own from there
        src: framed ? (prev?.src ?? window.location.pathname + window.location.search) : null,
        scale: Math.min(1, (window.innerHeight - 24) / 868),
      }))
    }
    decide()
    window.addEventListener('resize', decide)
    return () => window.removeEventListener('resize', decide)
  }, [path])

  if (!mode) return null
  if (!mode.src) return <>{children}</>

  return (
    <div className="h-dvh overflow-hidden flex items-center justify-center bg-[#dedcd5]">
      <div style={{ width: 414 * mode.scale, height: 868 * mode.scale }}>
        <div style={{ scale: mode.scale }} className="origin-top-left w-[414px] h-[868px] p-3 rounded-[62px] bg-[#141414] shadow-2xl ring-1 ring-white/20">
          <div className="relative w-[390px] h-[844px] rounded-[50px] overflow-hidden bg-gray-50 flex flex-col">
            <div aria-hidden className="h-[47px] shrink-0 flex items-center justify-between px-8 text-[15px] font-semibold">
              <span>9:41</span>
              <span className="absolute left-1/2 top-[11px] -translate-x-1/2 w-[120px] h-[34px] rounded-full bg-black" />
              <span className="flex items-center gap-1.5">
                <svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor"><path d="M0 8h3v3H0zM5 6h3v5H5zM10 3h3v8h-3zM15 0h3v11h-3z" /></svg>
                <span className="inline-block w-6 h-3 rounded-[4px] border border-current p-px"><span className="block h-full w-4/5 rounded-[2px] bg-current" /></span>
              </span>
            </div>
            <iframe src={mode.src.startsWith(BASE) ? mode.src : BASE + mode.src} title="Workstr app" className="flex-1 w-full border-0" />
            <span aria-hidden className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-[5px] rounded-full bg-black/80 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  )
}
