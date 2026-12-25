'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import ApplicantSheet from '@/components/ApplicantSheet'
import CountUp from '@/components/CountUp'
import DashboardShell from '@/components/DashboardShell'
import { Segmented } from '@/components/Filters'
import Icon from '@/components/Icon'
import Media from '@/components/Media'
import MediaManager from '@/components/MediaManager'
import VacancyOptimizer, { review } from '@/components/VacancyOptimizer'
import { useCompany, type CompanyData } from '@/lib/company'
import { normalizeSkill } from '@/lib/matching/skills-graph'
import { cover } from '@/lib/photo'
import { CONTRACT_LABEL, LEVEL_LABEL, REMOTE_LABEL, STAGES, ago, initials, splitSkills, type VacancyRow } from '@/lib/types'

const FIELD = 'mt-1.5 w-full rounded-full border bg-white px-5 py-3 text-[15px] text-gray-900 focus:outline-none focus:border-black'
const LABEL = 'block text-xs font-semibold uppercase tracking-wider text-gray-500'
const STATUS = [['active', 'Actief'], ['paused', 'Gepauzeerd'], ['closed', 'Gesloten']] as const
const STAGE_LABEL: Record<string, string> = Object.fromEntries(STAGES)
const entries = (labels: Record<string, string>) => Object.entries(labels).map(([v, l]) => [v, l] as const)

const toForm = (v: VacancyRow) => ({
  title: v.title,
  description: v.description ?? '',
  location: v.location ?? '',
  remote_type: v.remote_type,
  experience_level: v.experience_level,
  contract_type: v.contract_type ?? 'vast',
  salary_min: String(v.salary_min ?? ''),
  salary_max: String(v.salary_max ?? ''),
  skills: v.skills ?? [],
  must_have_skills: v.must_have_skills ?? [],
  hook: v.hook ?? '',
  questions: [0, 1, 2].map(i => v.questions?.[i] ?? ''),
})
type Form = ReturnType<typeof toForm>

function Editor({ vacancy, onSave, onDirty }: { vacancy: VacancyRow; onSave: (patch: object) => Promise<boolean>; onDirty: (dirty: boolean) => void }) {
  const [form, setForm] = useState<Form>(() => toForm(vacancy))
  const [skill, setSkill] = useState('')
  const [problem, setProblem] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(vacancy))

  function set(patch: Partial<Form>) {
    const next = { ...form, ...patch }
    setForm(next)
    setSaved(false)
    setProblem('')
    onDirty(JSON.stringify(next) !== JSON.stringify(toForm(vacancy)))
  }

  function addSkills(e: React.FormEvent) {
    e.preventDefault()
    const added = splitSkills(skill).filter(s => !form.skills.some(x => normalizeSkill(x) === normalizeSkill(s)))
    set({ skills: [...form.skills, ...added] })
    setSkill('')
  }

  async function save() {
    const min = form.salary_min ? Number(form.salary_min) : null
    const max = form.salary_max ? Number(form.salary_max) : null
    if (!form.title.trim()) return setProblem('Vul een functietitel in.')
    if ((min ?? 0) < 0 || (max ?? 0) < 0 || (min && max && min > max)) return setProblem('Het minimumsalaris mag niet hoger zijn dan het maximum.')
    if (vacancy.status === 'active' && !min) return setProblem('Een actieve vacature heeft een salaris nodig.')
    setBusy(true)
    const title = form.title.trim()
    const ok = await onSave({ ...form, hook: form.hook.trim() || null, questions: form.questions.map(q => q.trim()).filter(Boolean), title, location: form.location || null, salary_min: min, salary_max: max })
    setBusy(false)
    if (ok) {
      setForm({ ...form, title })
      setSaved(true)
      onDirty(false)
    }
  }

  const choice = (label: string, key: 'remote_type' | 'experience_level' | 'contract_type', labels: Record<string, string>) => (
    <div>
      <p className={`${LABEL} mb-1.5`}>{label}</p>
      <Segmented label={label} value={form[key]} onChange={value => set({ [key]: value })} options={entries(labels)} className="w-full" />
    </div>
  )

  return (
    <div className="space-y-4">
      <section className="card p-6 space-y-5">
        <h2 className="text-lg font-semibold">De functie</h2>
        <label className={LABEL}>
          Functietitel
          <input value={form.title} onChange={e => set({ title: e.target.value })} className={`${FIELD} normal-case tracking-normal font-normal`} />
        </label>
        <label className={LABEL}>
          Beschrijving
          <textarea value={form.description} onChange={e => set({ description: e.target.value })} className={`${FIELD} !rounded-3xl h-64 leading-relaxed normal-case tracking-normal font-normal`} />
          <span className={`mt-1 block text-right normal-case tracking-normal font-normal ${form.description.length < 250 ? 'text-orange-600' : 'text-gray-400'}`}>
            {form.description.length} tekens{form.description.length < 250 ? ' · richt op 250+' : ''}
          </span>
        </label>
      </section>

      <section className="card p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Skills</h2>
          <p className="text-sm text-gray-500">Tik op de ster om een skill verplicht te maken. Hierop worden kandidaten gematcht.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {form.skills.map(s => {
            const must = form.must_have_skills.includes(s)
            return (
              <span key={s} className={`burst flex items-center gap-1 rounded-full py-1.5 pl-1.5 pr-2 text-sm ${must ? 'bg-[#16110d] text-white' : 'bg-gray-100'}`}>
                <button type="button" aria-pressed={must} aria-label={`${s} verplicht`} onClick={() => set({ must_have_skills: must ? form.must_have_skills.filter(x => x !== s) : [...form.must_have_skills, s] })} className="w-6 h-6 flex items-center justify-center">
                  <Icon name="star" className="w-4 h-4" fill={must} />
                </button>
                {s}
                <button type="button" aria-label={`${s} verwijderen`} onClick={() => set({ skills: form.skills.filter(x => x !== s), must_have_skills: form.must_have_skills.filter(x => x !== s) })} className="w-6 h-6 flex items-center justify-center opacity-60">
                  <Icon name="cross" className="w-3.5 h-3.5" />
                </button>
              </span>
            )
          })}
          {form.skills.length === 0 && <span className="text-sm text-gray-500">Nog geen skills.</span>}
        </div>
        <form onSubmit={addSkills} className="flex gap-2">
          <input value={skill} onChange={e => setSkill(e.target.value)} placeholder="Skill toevoegen, meerdere met komma's" aria-label="Skill toevoegen" className={`${FIELD} !mt-0 min-w-0`} />
          <button className="shrink-0 rounded-full bg-black px-5 text-sm font-medium text-white">+ Toevoegen</button>
        </form>
      </section>

      <section className="card p-6 space-y-5">
        <h2 className="text-lg font-semibold">Voorwaarden</h2>
        <label className={LABEL}>
          Locatie
          <input value={form.location} onChange={e => set({ location: e.target.value })} className={`${FIELD} normal-case tracking-normal font-normal`} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {([['salary_min', 'Salaris vanaf (€ p/m)'], ['salary_max', 'Salaris tot (€ p/m)']] as const).map(([key, label]) => (
            <label key={key} className={LABEL}>
              {label}
              <input type="number" min="0" step="100" value={form[key]} onChange={e => set({ [key]: e.target.value })} className={`${FIELD} normal-case tracking-normal font-normal`} />
            </label>
          ))}
        </div>
        {choice('Werkwijze', 'remote_type', REMOTE_LABEL)}
        {choice('Ervaring', 'experience_level', LEVEL_LABEL)}
        {choice('Contract', 'contract_type', CONTRACT_LABEL)}
      </section>

      <section className="card p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Pak ze in 2 seconden</h2>
          <p className="text-sm text-gray-500">Deze zin staat groot over je video. Concreet werkt: “Zo ziet onze dinsdag eruit”.</p>
        </div>
        <input value={form.hook} maxLength={90} onChange={e => set({ hook: e.target.value })} aria-label="Openingszin van je video" placeholder="Wat moet iemand meteen lezen?" className={`${FIELD} !mt-0`} />
        <div>
          <h3 className="font-semibold">Vragen aan kandidaten</h3>
          <p className="text-sm text-gray-500">Maximaal 3. Zo krijg je alleen serieuze, passende reacties.</p>
        </div>
        {form.questions.map((q, i) => (
          <input key={i} value={q} maxLength={120} onChange={e => set({ questions: form.questions.map((x, n) => (n === i ? e.target.value : x)) })} aria-label={`Vraag ${i + 1}`} placeholder={['Welke certificaten heb je?', 'Wanneer kun je starten?', 'Waarom deze functie?'][i]} className={`${FIELD} !mt-0`} />
        ))}
      </section>

      {(dirty || saved || problem) && (
        <div className="rise sticky bottom-24 md:bottom-4 z-10 flex items-center gap-3 rounded-full bg-white p-2 pl-5 shadow-[0_0_0_1px_rgb(20_18_12/0.08),0_18px_40px_-16px_rgb(20_18_12/0.45)]" role="status">
          <p className={`flex-1 text-sm ${problem ? 'text-red-700' : ''}`}>{problem || (saved && !dirty ? 'Opgeslagen ✓' : 'Niet opgeslagen wijzigingen')}</p>
          {dirty && (
            <>
              <button type="button" onClick={() => { setForm(toForm(vacancy)); setProblem(''); onDirty(false) }} className="rounded-full px-4 py-2.5 text-sm font-medium">Annuleren</button>
              <button type="button" onClick={save} disabled={busy} className="rounded-full bg-black px-6 py-2.5 text-sm font-medium text-white disabled:opacity-60">{busy ? 'Bezig...' : 'Opslaan'}</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function Detail({ data, v, update, saveNote }: { data: CompanyData; v: VacancyRow } & Pick<ReturnType<typeof useCompany>, 'update' | 'saveNote'>) {
  const [dirty, setDirty] = useState(false)
  const [optimize, setOptimize] = useState(false)
  const [openId, setOpenId] = useState('')
  // Bumped when the optimiser changes the vacancy, so the form reloads; a normal save keeps it mounted
  const [version, setVersion] = useState(0)
  const applicants = data.applicants.filter(a => a.vacancy.id === v.id)
  const stats = data.stats[v.id] ?? { seen: 0, liked: 0 }
  const r = review(data, v)
  const open = applicants.find(a => a.id === openId)
  const funnel = [['Gezien', Number(stats.seen)], ['Interesse', Number(stats.liked)], ['Matches', applicants.length], ['Gesprek', applicants.filter(a => a.stamps.interviewed_at).length], ['Hires', applicants.filter(a => a.stamps.hired_at).length]] as const
  const max = Math.max(1, ...funnel.map(f => f[1]))

  return (
    <div className="max-w-6xl">
      <header className="rise relative overflow-hidden rounded-[24px] text-white">
        <Media src={cover(v)} className="absolute inset-0 w-full h-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-r from-black/75 to-black/25" />
        <div className="relative p-6 min-h-44 flex flex-col justify-end gap-3">
          <h2 className="text-3xl font-semibold">{v.title}</h2>
          <p className="text-sm text-white/90">{v.location} · {REMOTE_LABEL[v.remote_type]} · {LEVEL_LABEL[v.experience_level]} · geplaatst {ago(v.created_at)} geleden</p>
          <div className="self-start rounded-full bg-white text-gray-900">
            <Segmented label="Status" value={v.status} onChange={status => update('vacancies', v.id, { status })} options={STATUS} />
          </div>
        </div>
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start">
        <div className="space-y-4">
        <MediaManager companyId={data.company.id} media={v.media ?? []} onSave={media => update('vacancies', v.id, { media })} />
        <Editor key={version} vacancy={v} onSave={patch => update('vacancies', v.id, patch)} onDirty={setDirty} />
        </div>

        <div className="space-y-4">
          <section className="rounded-[24px] p-5 text-white bg-[linear-gradient(135deg,#ff8b66_0%,#ff5a33_50%,#8d81f3_100%)]">
            <div className="flex items-center gap-4">
              <p className="text-5xl font-light"><CountUp value={r.score} /></p>
              <div>
                <p className="font-semibold">Vacaturekwaliteit</p>
                <p className="text-sm text-white/90">{r.suggestions.length ? `${r.suggestions.length} ${r.suggestions.length === 1 ? 'verbetering' : 'verbeteringen'} mogelijk` : 'Alles op orde'}</p>
              </div>
            </div>
            {r.suggestions.length > 0 && (
              <>
                <ul className="mt-3 space-y-1 text-sm text-white/90">
                  {r.suggestions.map(s => <li key={s.id}>• {s.label}</li>)}
                </ul>
                <button onClick={() => setOptimize(true)} disabled={dirty} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-medium text-gray-900 disabled:opacity-60">
                  <Icon name="spark" className="w-4 h-4 text-green-500" fill /> {dirty ? 'Sla eerst je wijzigingen op' : 'Verbeter deze vacature'}
                </button>
              </>
            )}
          </section>

          <section className="card p-5">
            <h2 className="font-semibold mb-3">Resultaat</h2>
            <div className="space-y-2">
              {funnel.map(([label, value]) => (
                <div key={label} className="flex items-center gap-3 text-sm">
                  <span className="w-20 text-gray-500">{label}</span>
                  <div className="flex-1 h-2.5 rounded-full bg-gray-100 overflow-hidden"><div className="grow h-full rounded-full bg-purple-500" style={{ width: `${(value / max) * 100}%` }} /></div>
                  <span className="w-7 text-right font-semibold">{value}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold mb-2">Kandidaten ({applicants.length})</h2>
            {applicants.length === 0 && <p className="text-sm text-gray-500">Nog niemand. Zeg ja op interesse en de kandidaat staat hier.</p>}
            <ul className="space-y-2">
              {applicants.map(a => (
                <li key={a.id} className="flex items-center gap-2">
                  <button onClick={() => setOpenId(a.id)} className="flex flex-1 min-w-0 items-center gap-3 rounded-full p-1 text-left hover:bg-gray-50">
                    <span className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] text-xs font-medium text-white flex items-center justify-center">{initials(a.candidate.name)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{a.candidate.name}</span>
                      <span className="block text-xs text-gray-500">{STAGE_LABEL[a.status]} · {a.detail.score}%</span>
                    </span>
                  </button>
                  <Link href={`/chat?id=${a.id}`} aria-label={`Bericht aan ${a.candidate.name}`} className="w-9 h-9 shrink-0 rounded-full bg-gray-100 flex items-center justify-center"><Icon name="chat" className="w-4 h-4" /></Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {optimize && <VacancyOptimizer data={data} vacancies={[v]} onClose={() => setOptimize(false)} onApply={async (id, patch) => {
        const ok = await update('vacancies', id, patch)
        setVersion(n => n + 1)
        return ok
      }} />}
      {open && <ApplicantSheet key={open.id} applicant={open} onClose={() => setOpenId('')} onStage={s => update('matches', open.id, { status: s })} onNote={n => saveNote(open.id, n)} />}
    </div>
  )
}

function VacancyView() {
  const id = useSearchParams().get('id')
  const { data, error, update, saveNote } = useCompany()
  const v = data?.vacancies.find(x => x.id === id)

  return (
    <DashboardShell
      title="Vacature"
      subtitle="Alles bekijken en direct aanpassen"
      company={data?.company.name}
      error={error}
      actions={<Link href="/dashboard/vacancies" className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium shadow-sm"><Icon name="back" className="w-4 h-4" /> Alle vacatures</Link>}
    >
      {!data ? <p className="text-gray-500">Laden...</p> : v ? <Detail key={v.id} data={data} v={v} update={update} saveNote={saveNote} /> : <p className="text-gray-500">Deze vacature bestaat niet (meer).</p>}
    </DashboardShell>
  )
}

export default function VacancyViewPage() {
  return (
    <Suspense>
      <VacancyView />
    </Suspense>
  )
}
