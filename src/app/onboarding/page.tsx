'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import AuthProviders from '@/components/AuthProviders'
import CvUpload from '@/components/CvUpload'
import Icon from '@/components/Icon'
import Loading from '@/components/Loading'
import Logo from '@/components/Logo'
import Wave from '@/components/Wave'
import { keepCv } from '@/lib/cv'
import { EMPTY, loadDraft, saveProfile, storeDraft, withExamples, type Draft } from '@/lib/draft'
import { homeFor } from '@/lib/session'
import { createClient, DEMO } from '@/lib/supabase/client'
import { LEVEL_LABEL, REMOTE_LABEL, splitSkills } from '@/lib/types'

const SKILLS = ['React', 'TypeScript', 'Python', 'Node.js', 'SQL', 'Figma', 'AWS', 'Java', 'Sales', 'Marketing', 'Klantcontact', 'Projectmanagement', 'Lassen', 'Elektrotechniek', 'Logistiek', 'Administratie']
const SECTORS = ['Tech & IT', 'Bouw & techniek', 'Industrie', 'Zorg', 'Zakelijke diensten', 'Retail & horeca']
const SIZES = ['1-10', '11-50', '51-200', '200+']
const STEPS = { candidate: 6, company: 5 }
const FIELD = 'mt-1 w-full rounded-full bg-white border px-5 py-3.5 text-base text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-black'
const delay = (step: number) => ({ '--step': step }) as React.CSSProperties

function Chips({ options, selected, onPick }: { options: readonly (readonly [string, string])[]; selected: string[]; onPick: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([value, label], i) => {
        const on = selected.includes(value)
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(value)}
            style={delay(i / 3)}
            className={`rise rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-90 ${on ? 'bg-black text-white scale-105' : 'bg-white shadow-sm'}`}
          >
            {on ? '✓ ' : ''}
            {label}
          </button>
        )
      })}
    </div>
  )
}

const same = (values: string[]) => values.map(v => [v, v] as const)

export default function OnboardingPage() {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [userId, setUserId] = useState('')
  const [back, setBack] = useState(false)
  const [done, setDone] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [account, setAccount] = useState({ email: '', password: '' })
  const [own, setOwn] = useState('')

  async function finish(id: string, answers: Draft) {
    // Demo = test phase: nothing is mandatory
    const d = DEMO ? withExamples(answers) : answers
    if (DEMO) setDraft(d)
    setBusy(true)
    setError('')
    try {
      const home = await saveProfile(id, d)
      setDone(home)
      setTimeout(() => router.push(home), 2400)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  useEffect(() => {
    async function load() {
      const saved = loadDraft()
      // The landing page already asked whether you look for work or for people
      const picked = new URLSearchParams(window.location.search).get('role')
      if ((picked === 'candidate' || picked === 'company') && picked !== saved.role) Object.assign(saved, { role: picked, step: 1 })
      // Signed in already (back from Google, Microsoft, Apple or the confirmation mail)
      const user = DEMO ? null : (await createClient().auth.getUser()).data.user
      if (user) {
        const home = await homeFor(user.id)
        if (home !== '/onboarding') return router.replace(home)
        setUserId(user.id)
        if (saved.role && saved.step >= STEPS[saved.role]) finish(user.id, saved)
      }
      setDraft(saved)
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once
  }, [])

  if (!draft) return <Loading />

  const set = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    storeDraft(next)
  }
  const go = (step: number) => {
    setBack(step < draft.step)
    setError('')
    set({ step })
  }
  const total = draft.role ? STEPS[draft.role] : 6
  const candidate = draft.role === 'candidate'
  const isAccount = draft.role !== '' && draft.step === total

  function next(e: React.FormEvent) {
    e.preventDefault()
    if (DEMO) return go(draft!.step + 1)
    if (candidate && draft!.step === 2 && !draft!.cvName) return setError('Voeg eerst je CV toe.')
    if (candidate && draft!.step === 4 && draft!.skills.length < 3) return setError('Kies minimaal 3 skills.')
    if (!candidate && draft!.step === 2 && (!draft!.sector || !draft!.size)) return setError('Kies een sector en een grootte.')
    // Signed in already: no account step needed
    if (userId && draft!.step === total - 1) return void finish(userId, { ...draft!, step: total })
    go(draft!.step + 1)
  }

  async function withEmail(e: React.FormEvent) {
    e.preventDefault()
    if (DEMO) return finish('', draft!)
    setBusy(true)
    setError('')
    const { data, error } = await createClient().auth.signUp({
      ...account,
      options: { emailRedirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/onboarding/` },
    })
    if (error) {
      setError(error.message)
      setBusy(false)
    } else if (data.session) finish(data.user!.id, draft!)
    else {
      setDone('mail')
      setBusy(false)
    }
  }

  if (done) {
    const mail = done === 'mail'
    return (
      <div className="min-h-dvh flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#f6a08f] via-[#ef5a46] to-[#8f78e0] p-6 text-white" role="status">
        {['top-[14%] left-[12%] w-5 h-5', 'top-[24%] right-[14%] w-9 h-9', 'bottom-[22%] left-[20%] w-4 h-4', 'bottom-[14%] right-[22%] w-6 h-6'].map((dot, i) => (
          <span key={dot} aria-hidden className={`float absolute rounded-full bg-white/70 ${dot}`} style={{ animationDelay: `${-i * 0.7}s` }} />
        ))}
        <div className="burst text-center">
          <svg viewBox="0 0 100 100" className="mx-auto mb-6 w-32 h-32" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle className="draw" pathLength="1" cx="50" cy="50" r="44" />
            <path className="draw" pathLength="1" style={{ animationDelay: '0.6s' }} d="M30 52l14 14 27-30" />
          </svg>
          <h1 className="text-3xl font-semibold">{mail ? 'Check je mail' : `Welkom, ${(candidate ? draft.name : draft.contact).split(' ')[0]}!`}</h1>
          <p className="mt-2 text-white/85">{mail ? `Klik op de link in de mail aan ${account.email} om je account te activeren.` : candidate ? 'Je profiel staat klaar.' : `${draft.company} staat klaar.`}</p>
        </div>
      </div>
    )
  }

  const title = (text: string, sub: string) => (
    <div>
      <h1 className="rise text-3xl font-semibold tracking-tight">{text}</h1>
      <p className="rise mt-2 text-gray-500" style={delay(1)}>{sub}</p>
    </div>
  )
  const input = (label: string, key: 'name' | 'jobTitle' | 'location' | 'company' | 'kvk' | 'website' | 'city' | 'contact', step: number, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="rise block text-sm font-medium" style={delay(step)}>
      {label}
      <input value={draft[key]} onChange={e => set({ [key]: e.target.value })} required className={FIELD} {...props} />
    </label>
  )

  return (
    <div className="min-h-dvh overflow-x-hidden flex flex-col max-w-lg mx-auto px-5 pt-4 pb-6">
      <header className="flex items-center gap-3 h-11 mb-6">
        {draft.role ? (
          <button onClick={() => (draft.step <= 1 ? (setBack(true), set({ role: '', step: 0 })) : go(draft.step - 1))} aria-label="Vorige" className="w-11 h-11 shrink-0 rounded-full bg-white shadow-sm flex items-center justify-center active:scale-90 transition">
            <Icon name="back" />
          </button>
        ) : (
          <Link href="/" aria-label="Terug naar start" className="w-11 h-11 shrink-0 rounded-full bg-white shadow-sm flex items-center justify-center">
            <Icon name="back" />
          </Link>
        )}
        {draft.role ? (
          <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-label="Voortgang" aria-valuenow={draft.step} aria-valuemin={0} aria-valuemax={total}>
            <div className="h-full rounded-full bg-gradient-to-r from-[#ef5a46] to-[#8f78e0] transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]" style={{ width: `${(draft.step / total) * 100}%` }} />
          </div>
        ) : (
          <div className="flex-1 flex justify-center pr-11">
            <Logo />
          </div>
        )}
      </header>

      <div key={`${draft.role}-${draft.step}`} className={`flex-1 flex flex-col ${back ? 'slide-back' : 'slide-next'}`}>
        {!draft.role ? (
          <div className="space-y-5">
            {title('Wat brengt je hier?', 'Kies er een, dan richten we Workstr daarop in.')}
            {(
              [
                ['candidate', 'Ik zoek werk', 'Bekijk video’s van werkplekken die bij je passen. Altijd gratis.', 'user'],
                ['company', 'Ik ben recruiter', 'Plaats vacatures en ontmoet kandidaten die ja zeggen.', 'case'],
              ] as const
            ).map(([role, label, text, icon], i) => (
              <button
                key={role}
                onClick={() => {
                  setBack(false)
                  set({ role, step: 1 })
                }}
                style={delay(i * 2 + 2)}
                className="rise group block w-full text-left transition-transform hover:-translate-y-1 active:scale-[0.97]"
              >
                <Wave
                  top={
                    <div className="flex items-center justify-between p-5 pb-0">
                      <span className="float w-14 h-14 rounded-full bg-white/20 flex items-center justify-center" style={{ animationDelay: `${-i}s` }}>
                        <Icon name={icon} className="w-7 h-7" />
                      </span>
                      <span className="w-11 h-11 rounded-full bg-black flex items-center justify-center transition-transform group-hover:translate-x-1">
                        <Icon name="arrow" />
                      </span>
                    </div>
                  }
                >
                  <span className="block text-xl font-semibold">{label}</span>
                  <span className="block text-sm text-white/85 mt-1">{text}</span>
                </Wave>
              </button>
            ))}
            <p className="rise text-center text-sm text-gray-500" style={delay(6)}>
              Al een account? <Link href="/login" className="font-medium text-black underline">Inloggen</Link>
            </p>
          </div>
        ) : isAccount ? (
          <div className="space-y-5">
            {title('Maak je account', 'Laatste stap. Daarna staat alles klaar.')}
            <AuthProviders onDemo={() => finish('', draft)} onError={setError} />
            <div className="rise flex items-center gap-3 text-sm text-gray-500" style={delay(3)}>
              <span className="h-px flex-1 bg-gray-200" /> of met e-mail <span className="h-px flex-1 bg-gray-200" />
            </div>
            <form onSubmit={withEmail} noValidate={DEMO} className="rise space-y-3" style={delay(4)}>
              <input type="email" required autoComplete="email" placeholder="jij@voorbeeld.nl" aria-label="E-mailadres" value={account.email} onChange={e => setAccount({ ...account, email: e.target.value })} className={FIELD} />
              <input type="password" required minLength={8} autoComplete="new-password" placeholder="Wachtwoord (min. 8 tekens)" aria-label="Wachtwoord" value={account.password} onChange={e => setAccount({ ...account, password: e.target.value })} className={FIELD} />
              <button disabled={busy} className="w-full rounded-full bg-black py-4 font-medium text-white transition active:scale-95 disabled:opacity-60">{busy ? 'Bezig...' : 'Account aanmaken'}</button>
            </form>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            {DEMO && <p className="text-center text-xs text-gray-500">Demo: er wordt geen echt account gemaakt en je wachtwoord wordt niet bewaard.</p>}
          </div>
        ) : (
          <form onSubmit={next} noValidate={DEMO} className="flex-1 flex flex-col gap-4">
            {candidate && draft.step === 1 && (
              <>
                {title('Hoe heet je?', 'Zo zien bedrijven je na een match.')}
                {input('Voor- en achternaam', 'name', 2, { autoComplete: 'name', autoFocus: true, placeholder: 'Lisa de Vries' })}
              </>
            )}
            {candidate && draft.step === 2 && (
              <>
                {title('Zet je CV erin', 'Alleen bedrijven waarmee je matcht kunnen het openen.')}
                <div className="rise" style={delay(2)}>
                  <CvUpload
                    name={draft.cvName}
                    onFile={async file => {
                      await keepCv(file)
                      setError('')
                      set({ cvName: file.name })
                    }}
                  />
                </div>
              </>
            )}
            {candidate && draft.step === 3 && (
              <>
                {title('Wat voor werk zoek je?', 'Hiermee kiezen we je eerste vacatures.')}
                {input('Functie', 'jobTitle', 2, { autoFocus: true, placeholder: 'Frontend developer' })}
                {input('Woonplaats', 'location', 3, { autoComplete: 'address-level2', placeholder: 'Amsterdam' })}
                <p className="text-sm font-medium">Ervaring</p>
                <Chips options={Object.entries(LEVEL_LABEL)} selected={[draft.level]} onPick={level => set({ level })} />
              </>
            )}
            {candidate && draft.step === 4 && (
              <>
                {title('Waar ben je goed in?', `Kies minimaal 3 skills. Gekozen: ${draft.skills.length}`)}
                <Chips
                  options={same([...SKILLS, ...draft.skills.filter(s => !SKILLS.includes(s))])}
                  selected={draft.skills}
                  onPick={skill => {
                    setError('')
                    set({ skills: draft.skills.includes(skill) ? draft.skills.filter(s => s !== skill) : [...draft.skills, skill] })
                  }}
                />
                <div className="flex gap-2">
                  <input value={own} onChange={e => setOwn(e.target.value)} placeholder="Andere skill" aria-label="Andere skill" className={`${FIELD} !mt-0`} />
                  <button
                    type="button"
                    onClick={() => {
                      set({ skills: [...new Set([...draft.skills, ...splitSkills(own)])] })
                      setOwn('')
                    }}
                    className="shrink-0 rounded-full bg-white px-4 font-medium shadow-sm"
                  >
                    + Voeg toe
                  </button>
                </div>
              </>
            )}
            {candidate && draft.step === 5 && (
              <>
                {title('Hoe wil je werken?', 'Je kunt dit later altijd aanpassen.')}
                <Chips options={Object.entries(REMOTE_LABEL)} selected={[draft.remote]} onPick={remote => set({ remote })} />
                <label className="rise card block p-5 mt-2 text-sm font-medium" style={delay(3)}>
                  Minimaal salaris per maand
                  <span className="block my-2 text-4xl font-semibold tabular-nums">€{draft.salary.toLocaleString('nl-NL')}</span>
                  <input type="range" min="2000" max="8000" step="250" value={draft.salary} onChange={e => set({ salary: Number(e.target.value) })} className="w-full accent-black" />
                </label>
              </>
            )}

            {!candidate && draft.step === 1 && (
              <>
                {title('Jullie bedrijf', 'De gegevens die kandidaten zien.')}
                {input('Bedrijfsnaam', 'company', 2, { autoComplete: 'organization', autoFocus: true, placeholder: 'TechCorp BV' })}
                {input('KvK-nummer', 'kvk', 3, { inputMode: 'numeric', pattern: '[0-9]{8}', title: '8 cijfers', placeholder: '12345678' })}
                {input('Website (mag later)', 'website', 4, { required: false, type: 'url', placeholder: 'https://' })}
              </>
            )}
            {!candidate && draft.step === 2 && (
              <>
                {title('Vertel iets meer', 'Zo passen de kandidaten beter.')}
                {input('Vestigingsplaats', 'city', 2, { autoFocus: true, placeholder: 'Rotterdam' })}
                <p className="text-sm font-medium">Sector</p>
                <Chips options={same(SECTORS)} selected={[draft.sector]} onPick={sector => (setError(''), set({ sector }))} />
                <p className="text-sm font-medium">Aantal medewerkers</p>
                <Chips options={same(SIZES)} selected={[draft.size]} onPick={size => (setError(''), set({ size }))} />
              </>
            )}
            {!candidate && draft.step === 3 && (
              <>
                {title('Wie ben jij?', 'De contactpersoon voor kandidaten.')}
                {input('Jouw naam', 'contact', 2, { autoComplete: 'name', autoFocus: true, placeholder: 'Alex Morgan' })}
              </>
            )}
            {!candidate && draft.step === 4 && (
              <>
                {title('Waarom werken bij jullie?', 'Een paar zinnen zijn genoeg.')}
                <label className="rise block text-sm font-medium" style={delay(2)}>
                  Over {draft.company}
                  <textarea required minLength={20} autoFocus value={draft.about} onChange={e => set({ about: e.target.value })} placeholder="Wat maken jullie, en wat krijgt iemand bij jullie?" className={`${FIELD} !rounded-3xl h-36`} />
                </label>
              </>
            )}

            <div className="mt-auto pt-4">
              {error && <p className="mb-2 text-sm text-red-700" role="alert">{error}</p>}
              {DEMO && <p className="mb-2 text-center text-xs text-gray-500">Testfase: je mag alles leeg laten en op Volgende tikken.</p>}
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-black py-4 font-medium text-white transition active:scale-95 disabled:opacity-60">
                Volgende <Icon name="arrow" />
              </button>
            </div>
          </form>
        )}
      </div>

      {draft.role && (
        <button
          onClick={() => {
            setBack(true)
            set({ ...EMPTY })
          }}
          className="mt-3 text-xs text-gray-500 underline self-center"
        >
          Opnieuw beginnen
        </button>
      )}
    </div>
  )
}
