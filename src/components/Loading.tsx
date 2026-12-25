import Logo from '@/components/Logo'

export default function Loading({ error }: { error?: string }) {
  if (error) return <p className="p-6 text-red-700" role="alert">{error}</p>
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-5" role="status" aria-label="Laden">
      <span className="relative flex w-20 h-20 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-gray-200 border-t-green-500 animate-spin" aria-hidden />
        <Logo size="w-10 h-10" name={false} />
      </span>
    </div>
  )
}
