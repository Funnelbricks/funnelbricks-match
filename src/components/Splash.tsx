import Wordmark from '@/components/Wordmark'

/** Opening screen: the W draws itself, then fades to the landing page. */
export default function Splash() {
  return (
    <div className="splash-out fixed inset-0 z-[60] flex items-center justify-center bg-gradient-to-br from-[#ff8b66] via-[#ff5a3c] to-[#8d81f3] text-white" aria-hidden>
      <Wordmark draw white className="burst w-64" />
    </div>
  )
}
