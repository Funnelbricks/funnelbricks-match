'use client'

import Icon from '@/components/Icon'

type Value = string | number

/** One choice out of a few: a pill track with a dark selected segment. */
export function Segmented<T extends Value>({ label, value, options, onChange, className = '' }: {
  label: string
  value: T
  options: readonly (readonly [T, string, number?])[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={`inline-flex max-w-full overflow-x-auto [scrollbar-width:none] rounded-full bg-gray-100 p-1 ${className}`}>
      {options.map(([v, text, count]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200 ${value === v ? 'bg-[#16110d] text-white shadow' : 'text-gray-600 hover:text-black'}`}
        >
          {text}
          {count !== undefined && <span className={`rounded-full px-1.5 text-[11px] ${value === v ? 'bg-white/20' : 'bg-white'}`}>{count}</span>}
        </button>
      ))}
    </div>
  )
}

export function SearchField({ value, onChange, placeholder, className = '' }: { value: string; onChange: (value: string) => void; placeholder: string; className?: string }) {
  return (
    <span className={`flex items-center gap-2 rounded-full border bg-white px-4 shadow-sm focus-within:border-black ${className}`}>
      <Icon name="search" className="w-4 h-4 shrink-0 text-gray-400" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label="Zoeken" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm focus:outline-none" />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Zoekveld wissen" className="text-gray-400">
          <Icon name="cross" className="w-4 h-4" />
        </button>
      )}
    </span>
  )
}

/** The filters that are on, each removable, plus reset and the number of results. */
export function ActiveFilters({ chips, count, noun, onReset }: { chips: [string, () => void][]; count: number; noun: [string, string]; onReset: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
      <span className="text-gray-500">{count} {count === 1 ? noun[0] : noun[1]}</span>
      {chips.map(([text, remove]) => (
        <button key={text} type="button" onClick={remove} aria-label={`Filter ${text} verwijderen`} className="burst flex items-center gap-1.5 rounded-full bg-gray-100 py-1 pl-3 pr-2">
          {text} <Icon name="cross" className="w-3 h-3" />
        </button>
      ))}
      {chips.length > 0 && <button type="button" onClick={onReset} className="underline">Alles wissen</button>}
    </div>
  )
}
