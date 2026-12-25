export default function Logo({ name = true }: { name?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="w-8 h-8 rounded-full bg-black flex items-center justify-center" aria-hidden>
        <span className="w-3 h-3 rounded-full bg-gradient-to-br from-[#f6a08f] to-[#8f78e0]" />
      </span>
      {name && <span className="font-semibold text-lg tracking-tight">JobMatch</span>}
    </span>
  )
}
