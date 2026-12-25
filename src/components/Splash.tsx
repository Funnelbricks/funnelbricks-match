/** Opening screen: the check-W draws itself, then fades to the landing page. */
export default function Splash() {
  return (
    <div className="splash-out fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0f0f10] text-white" aria-hidden>
      <svg viewBox="0 0 100 100" className="burst w-28 h-28" fill="none" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id="splash" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#ff5a43" />
            <stop offset=".55" stopColor="#ff7d6b" />
            <stop offset="1" stopColor="#a48cf0" />
          </linearGradient>
        </defs>
        <path className="draw" pathLength="1" d="M17 39 32 70 47 46 61 70 83 27" stroke="url(#splash)" />
      </svg>
      <p className="rise mt-3 text-4xl font-bold tracking-tighter" style={{ '--step': 4 } as React.CSSProperties}>workstr</p>
    </div>
  )
}
