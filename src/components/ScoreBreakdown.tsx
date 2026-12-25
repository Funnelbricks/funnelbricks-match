import type { matchDetail } from '@/lib/score'

export default function ScoreBreakdown({ detail, accent = 'bg-green-500' }: { detail: ReturnType<typeof matchDetail>; accent?: string }) {
  const bars = [
    ['Skills', detail.breakdown.skills],
    ['Ervaring', detail.breakdown.experience],
    ['Plek', detail.breakdown.remote],
    ['Salaris', detail.breakdown.salary],
  ] as const

  return (
    <div className="space-y-4">
      {detail.blockers.length > 0 && (
        <div className="rounded-3xl bg-orange-50 px-4 py-3 text-sm text-orange-900">
          <p className="font-semibold">Waarom dit niet helemaal past</p>
          <ul className="mt-1 space-y-0.5">{detail.blockers.map(b => <li key={b}>• {b}</li>)}</ul>
        </div>
      )}
      <div className="space-y-2">
        {bars.map(([label, value]) => (
          <div key={label} className="flex items-center gap-3 text-sm">
            <span className="w-20 text-gray-500">{label}</span>
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className={`grow h-full rounded-full ${accent}`} style={{ width: `${value}%` }} />
            </div>
            <span className="w-10 text-right font-medium">{value}%</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {detail.skillsDetail.map(s => (
          <span
            key={s.skill}
            className={`px-3 py-1.5 rounded-full text-sm ${
              s.match === 'direct' ? 'bg-green-100 text-green-700' : s.match === 'inferred' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-500 line-through'
            }`}
          >
            {s.match === 'direct' ? '✓ ' : s.match === 'inferred' ? '≈ ' : ''}
            {s.skill}
          </span>
        ))}
      </div>
    </div>
  )
}
