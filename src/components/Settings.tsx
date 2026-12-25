'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import DashboardShell from '@/components/DashboardShell'
import { Segmented } from '@/components/Filters'
import Icon, { type IconName } from '@/components/Icon'
import Loading from '@/components/Loading'
import { defaultReplies } from '@/lib/chat'
import { useCompany, type Company } from '@/lib/company'
import { CALL_TIMES, PREFS_KEY, type Prefs } from '@/lib/prefs'
import { PLANS, planFor } from '@/lib/plans'
import { useSession, type Session } from '@/lib/session'
import { createClient, DEMO } from '@/lib/supabase/client'
import { setPrefs, usePrefs } from '@/lib/use-prefs'

const FIELD = 'mt-1.5 w-full rounded-full border bg-white px-5 py-3 text-[15px] text-gray-900 focus:outline-none focus:border-black'
const LABEL = 'block text-sm font-medium text-gray-600'
const PRIMARY = 'rounded-full bg-black px-6 py-2.5 text-sm font-medium text-white disabled:opacity-40'
const QUIET = 'rounded-full bg-gray-100 px-5 py-2.5 text-sm font-medium'

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rise card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {hint && <p className="text-sm text-gray-500">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[15px] font-medium">{title}</p>
        {hint && <p className="text-sm text-gray-500">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`h-8 w-14 shrink-0 rounded-full p-1 transition-colors ${on ? 'bg-green-500' : 'bg-gray-200'}`}>
      <span className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : ''}`} />
    </button>
  )
}

/** Result of the last action, announced to screen readers. */
function Status({ text }: { text: string }) {
  return <p role="status" className="text-sm text-gray-600">{text}</p>
}

function CompanyPanel({ company, onSave }: { company: Company; onSave: (patch: Partial<Company>) => Promise<boolean> }) {
  const [form, setForm] = useState({ name: company.name, kvk: company.kvk ?? '', website: company.website ?? '', description: company.description ?? '' })
  const [status, setStatus] = useState('')
  const set = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch })
    setStatus('')
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const name = form.name.trim()
    const website = form.website.trim()
    if (!name) return setStatus('Vul een bedrijfsnaam in.')
    const kvk = form.kvk.trim()
    if (kvk && !/^[0-9]{8}$/.test(kvk)) return setStatus('Een KvK-nummer heeft 8 cijfers.')
    // Shown to candidates, so only real web addresses
    if (website && !/^https?:\/\//i.test(website)) return setStatus('De website moet met https:// beginnen.')
    setStatus((await onSave({ name, kvk: kvk || null, website: website || null, description: form.description })) ? 'Opgeslagen ✓' : 'Opslaan is niet gelukt.')
  }

  return (
    <>
      <Card title="Bedrijfsprofiel" hint="Dit zien kandidaten.">
        <form onSubmit={save} className="space-y-4">
          <label className={LABEL}>Bedrijfsnaam<input required value={form.name} onChange={e => set({ name: e.target.value })} className={FIELD} /></label>
          <label className={LABEL}>KvK-nummer (nodig om te publiceren)<input value={form.kvk} inputMode="numeric" maxLength={8} onChange={e => set({ kvk: e.target.value })} className={FIELD} /></label>
          <label className={LABEL}>Website<input type="url" value={form.website} onChange={e => set({ website: e.target.value })} placeholder="https://" className={FIELD} /></label>
          <label className={LABEL}>
            Over ons
            <textarea value={form.description} maxLength={1000} onChange={e => set({ description: e.target.value })} className={`${FIELD} !rounded-3xl h-32`} />
            <span className="block text-right text-xs text-gray-400">{form.description.length}/1000</span>
          </label>
          <div className="flex items-center gap-3">
            <button className={PRIMARY}>Opslaan</button>
            <Status text={status} />
          </div>
        </form>
      </Card>
      <Card title="Zo zien kandidaten je">
        <div className="flex items-start gap-4 rounded-3xl bg-gray-100 p-4">
          <span className="w-14 h-14 shrink-0 rounded-full bg-gradient-to-br from-[#ff8b66] to-[#8d81f3] text-white text-xl font-semibold flex items-center justify-center">{(form.name || '?').charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="font-semibold">{form.name || 'Bedrijfsnaam'}</p>
            {form.website && <p className="truncate text-sm text-purple-600">{form.website}</p>}
            <p className="mt-1 text-sm text-gray-600 whitespace-pre-line">{form.description || 'Vertel in een paar zinnen wie jullie zijn.'}</p>
          </div>
        </div>
      </Card>
    </>
  )
}

function PlanPanel({ company, onSave }: { company: Company; onSave: (patch: Partial<Company>) => Promise<boolean> }) {
  const current = planFor(company.plan)
  return (
    <Card title="Abonnement" hint="Kandidaten zijn altijd gratis. Jullie betalen per maand, naar aantal actieve vacatures.">
      <div className="grid gap-3 sm:grid-cols-2">
        {PLANS.map(plan => {
          const on = plan.id === current.id
          return (
            <div key={plan.id} className={`rounded-3xl p-4 ${on ? 'bg-[#16110d] text-white' : 'bg-gray-100'}`}>
              <p className="text-sm font-medium">{plan.name}</p>
              <p className="text-3xl font-semibold">€{plan.price}<span className="text-sm font-normal opacity-70"> p/m</span></p>
              <p className="text-sm opacity-80">{plan.vacancies === Infinity ? 'Onbeperkt vacatures' : `${plan.vacancies} actieve ${plan.vacancies === 1 ? 'vacature' : 'vacatures'}`}</p>
              <button type="button" disabled={on || !DEMO} onClick={() => onSave({ plan: plan.id })} className={`mt-3 rounded-full px-4 py-2 text-sm font-medium ${on ? 'bg-white/15' : 'bg-white disabled:opacity-60'}`}>
                {on ? 'Huidig' : DEMO ? 'Kies (demo)' : 'Betalen volgt'}
              </button>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-gray-500">Prijzen excl. btw. Online betalen is nog niet gekoppeld.</p>
    </Card>
  )
}

function AccountPanel({ session }: { session: Session }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [mail, setMail] = useState('')
  const [pass, setPass] = useState('')

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await createClient().auth.updateUser({ email })
    setMail(error ? error.message : `Bevestig de wijziging via de mail naar ${email}.`)
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    if (password !== again) return setPass('De wachtwoorden zijn niet gelijk.')
    const { error } = await createClient().auth.updateUser({ password })
    setPass(error ? error.message : 'Wachtwoord gewijzigd ✓')
    if (!error) {
      setPassword('')
      setAgain('')
    }
  }

  async function remove() {
    if (!window.confirm('Je account en alles wat erbij hoort definitief verwijderen? Dit kan niet terug.')) return
    const supabase = createClient()
    if (!DEMO) {
      const { data: files } = await supabase.storage.from('cvs').list(session.userId)
      if (files?.length) await supabase.storage.from('cvs').remove(files.map(f => `${session.userId}/${f.name}`))
    }
    const { error } = await supabase.rpc('delete_my_account')
    if (error) return setPass(error.message)
    await supabase.auth.signOut({ scope: 'local' })
    router.replace('/')
  }

  async function logout(scope: 'local' | 'global') {
    await createClient().auth.signOut({ scope })
    router.replace('/')
  }

  return (
    <>
      <Card title="E-mailadres" hint={`Nu: ${session.email}`}>
        <form onSubmit={changeEmail} className="space-y-3">
          <label className={LABEL}>Nieuw e-mailadres<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className={FIELD} /></label>
          <button className={PRIMARY}>E-mail wijzigen</button>
          <Status text={mail} />
        </form>
      </Card>
      <Card title="Wachtwoord" hint="Minimaal 8 tekens.">
        <form onSubmit={changePassword} className="space-y-3">
          <label className={LABEL}>Nieuw wachtwoord<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" className={FIELD} /></label>
          <label className={LABEL}>Herhaal wachtwoord<input type="password" required minLength={8} value={again} onChange={e => setAgain(e.target.value)} autoComplete="new-password" className={FIELD} /></label>
          <button className={PRIMARY}>Wachtwoord wijzigen</button>
          <Status text={pass} />
        </form>
      </Card>
      <Card title="Uitloggen">
        <Row title="Dit apparaat">
          <button onClick={() => logout('local')} className={QUIET}>Uitloggen</button>
        </Row>
        <Row title="Alle apparaten" hint="Handig als je ergens ingelogd bent gebleven.">
          <button onClick={() => logout('global')} className={QUIET}>Overal uitloggen</button>
        </Row>
        <Row title="Account verwijderen" hint={DEMO ? 'In de demo wist dit je voorbeeldgegevens.' : 'Profiel, CV, reacties en chats worden gewist.'}>
          <button onClick={remove} className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-medium text-white">Verwijderen</button>
        </Row>
      </Card>
    </>
  )
}

function DisplayPanel({ prefs }: { prefs: Prefs }) {
  return (
    <Card title="Weergave" hint="Geldt voor deze browser en wordt meteen toegepast.">
      <Row title="Thema">
        <Segmented label="Thema" value={prefs.theme} onChange={theme => setPrefs({ theme })} options={[['light', 'Licht'], ['dark', 'Donker'], ['system', 'Systeem']]} />
      </Row>
      <Row title="Tekstgrootte">
        <Segmented label="Tekstgrootte" value={prefs.textSize} onChange={textSize => setPrefs({ textSize })} options={[['small', 'Klein'], ['normal', 'Normaal'], ['large', 'Groot']]} />
      </Row>
      <Row title="Minder beweging" hint="Zet animaties uit.">
        <Switch label="Minder beweging" on={prefs.reduceMotion} onChange={reduceMotion => setPrefs({ reduceMotion })} />
      </Row>
    </Card>
  )
}

function ChatPanel({ prefs, company }: { prefs: Prefs; company: boolean }) {
  const [text, setText] = useState('')
  const replies = prefs.quickReplies.length ? prefs.quickReplies : defaultReplies(company)

  function add(e: React.FormEvent) {
    e.preventDefault()
    const reply = text.trim()
    if (reply && !replies.includes(reply)) setPrefs({ quickReplies: [...replies, reply] })
    setText('')
  }

  function toggleTime(time: string) {
    const next = prefs.callTimes.includes(time) ? prefs.callTimes.filter(t => t !== time) : [...prefs.callTimes, time].sort()
    if (next.length) setPrefs({ callTimes: next })
  }

  return (
    <>
      <Card title="Chat">
        <Row title="Enter verstuurt" hint="Uit: Enter maakt een nieuwe regel.">
          <Switch label="Enter verstuurt" on={prefs.enterSends} onChange={enterSends => setPrefs({ enterSends })} />
        </Row>
        <Row title="Achtergrondpatroon">
          <Switch label="Achtergrondpatroon" on={prefs.wallpaper} onChange={wallpaper => setPrefs({ wallpaper })} />
        </Row>
      </Card>
      <Card title="Snelle antwoorden" hint="Staan klaar in een nieuw gesprek.">
        <ul className="space-y-2">
          {replies.map(reply => (
            <li key={reply} className="flex items-center gap-3 rounded-3xl bg-gray-100 py-2 pl-4 pr-2 text-sm">
              <span className="min-w-0 flex-1 break-words">{reply}</span>
              <button type="button" aria-label={`${reply} verwijderen`} onClick={() => setPrefs({ quickReplies: replies.filter(r => r !== reply) })} className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center"><Icon name="cross" className="w-4 h-4" /></button>
            </li>
          ))}
        </ul>
        <form onSubmit={add} className="flex gap-2">
          <input value={text} maxLength={200} onChange={e => setText(e.target.value)} placeholder="Nieuw antwoord" aria-label="Nieuw antwoord" className={`${FIELD} !mt-0 min-w-0`} />
          <button className={`${PRIMARY} shrink-0`} disabled={!text.trim()}>Toevoegen</button>
        </form>
        {prefs.quickReplies.length > 0 && <button type="button" onClick={() => setPrefs({ quickReplies: [] })} className="text-sm underline">Standaard herstellen</button>}
      </Card>
      <Card title="Beltijden" hint="Deze tijden stel je voor bij ‘Gesprek voorstellen’ (werkdagen).">
        <div className="flex flex-wrap gap-2">
          {CALL_TIMES.map(time => (
            <button key={time} type="button" aria-pressed={prefs.callTimes.includes(time)} onClick={() => toggleTime(time)} className={`rounded-full px-4 py-2.5 text-sm font-medium ${prefs.callTimes.includes(time) ? 'bg-[#16110d] text-white' : 'border bg-white'}`}>{time}</button>
          ))}
        </div>
      </Card>
    </>
  )
}

function WorkflowPanel({ prefs }: { prefs: Prefs }) {
  return (
    <Card title="Kandidatenpagina" hint="Zo opent de pagina standaard.">
      <Row title="Weergave">
        <Segmented label="Standaardweergave" value={prefs.candidatesView} onChange={candidatesView => setPrefs({ candidatesView })} options={[['board', 'Bord'], ['list', 'Lijst']]} />
      </Row>
      <Row title="Sorteren">
        <Segmented label="Standaard sorteren" value={prefs.candidatesSort} onChange={candidatesSort => setPrefs({ candidatesSort })} options={[['score', 'Beste match'], ['new', 'Nieuwste'], ['name', 'Naam']]} />
      </Row>
      <Row title="Ideale kandidaten" hint="Profielen waar je het liefst op matcht.">
        <Link href="/dashboard/ideal-candidates" className={QUIET}>Beheren</Link>
      </Row>
    </Card>
  )
}

function DataPanel({ session }: { session: Session }) {
  const [status, setStatus] = useState('')

  async function download() {
    const supabase = createClient()
    const tables = session.isCompany ? ['companies', 'vacancies', 'matches'] : ['candidates', 'matches']
    const results = await Promise.all(tables.map(table => supabase.from(table).select('*')))
    const failed = results.find(r => r.error)
    if (failed?.error) return setStatus(failed.error.message)
    const file = new Blob([JSON.stringify(Object.fromEntries(tables.map((t, i) => [t, results[i].data])), null, 2)], { type: 'application/json' })
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: 'workstr-gegevens.json' })
    link.click()
    URL.revokeObjectURL(link.href)
    setStatus('Bestand gedownload ✓')
  }

  function reset(keys: string[], message: string) {
    if (!window.confirm(message)) return
    keys.forEach(key => localStorage.removeItem(key))
    window.location.reload()
  }

  return (
    <Card title="Gegevens en privacy">
      <Row title="Mijn gegevens downloaden" hint="Een JSON-bestand met wat jij in Workstr kunt zien.">
        <button onClick={download} className={QUIET}>Downloaden</button>
      </Row>
      <Row title="Voorkeuren herstellen" hint="Weergave, chat en standaardinstellingen van deze browser.">
        <button onClick={() => reset([PREFS_KEY, 'workstr-pins'], 'Alle voorkeuren op deze browser herstellen?')} className={QUIET}>Herstellen</button>
      </Row>
      {DEMO && (
        <Row title="Demo opnieuw beginnen" hint="Zet de voorbeeldgegevens terug.">
          <button onClick={() => reset(['fb-demo-v6'], 'Alle wijzigingen in de demo wissen?')} className={QUIET}>Terugzetten</button>
        </Row>
      )}
      <Status text={status} />
      <Link href="/privacy" className="text-sm underline">Hoe we met je gegevens omgaan</Link>
    </Card>
  )
}

type Tab = 'company' | 'account' | 'display' | 'chat' | 'workflow' | 'data'

function Panels({ session, company }: { session: Session; company?: React.ReactNode }) {
  const prefs = usePrefs()
  const tabs: [Tab, IconName, string, string][] = [
    ...(company ? [['company', 'case', 'Bedrijf en abonnement', 'Profiel, KvK, pakket'] as [Tab, IconName, string, string]] : []),
    ['account', 'user', 'Account', 'E-mail, wachtwoord, uitloggen'],
    ['display', 'spark', 'Weergave', 'Thema, tekst, beweging'],
    ['chat', 'chat', 'Chat en gesprekken', 'Antwoorden, beltijden'],
    ...(company ? [['workflow', 'people', 'Werkwijze', 'Standaard voor kandidaten'] as [Tab, IconName, string, string]] : []),
    ['data', 'gear', 'Gegevens en privacy', 'Downloaden, herstellen'],
  ]
  const [tab, setTab] = useState<Tab>(tabs[0][0])

  return (
    <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <nav aria-label="Onderdelen" className="card flex gap-1 overflow-x-auto p-2 [scrollbar-width:none] lg:flex-col lg:sticky lg:top-3">
        {tabs.map(([value, icon, label, hint]) => (
          <button key={value} onClick={() => setTab(value)} aria-current={tab === value ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 rounded-full px-3 py-2 text-left transition-colors ${tab === value ? 'bg-[#16110d] text-white' : 'hover:bg-gray-100'}`}>
            <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${tab === value ? 'bg-white/15' : 'bg-gray-100'}`}><Icon name={icon} className="w-4 h-4" /></span>
            <span className="pr-2">
              <span className="block whitespace-nowrap text-sm font-medium">{label}</span>
              <span className={`hidden lg:block text-xs ${tab === value ? 'text-white/70' : 'text-gray-500'}`}>{hint}</span>
            </span>
          </button>
        ))}
      </nav>
      <div className="space-y-4">
        {/* Kept mounted so half-typed text survives switching sections */}
        {company && <div hidden={tab !== 'company'} className="space-y-4">{company}</div>}
        {tab === 'account' && <AccountPanel session={session} />}
        {tab === 'display' && <DisplayPanel prefs={prefs} />}
        {tab === 'chat' && <ChatPanel prefs={prefs} company={session.isCompany} />}
        {tab === 'workflow' && <WorkflowPanel prefs={prefs} />}
        {tab === 'data' && <DataPanel session={session} />}
      </div>
    </div>
  )
}

function CompanySettings({ session }: { session: Session }) {
  const { data, error, update } = useCompany()
  return (
    <DashboardShell title="Instellingen" subtitle="Je bedrijf, account en app" company={data?.company.name} error={error}>
      {data ? <Panels session={session} company={<><CompanyPanel company={data.company} onSave={p => update('companies', data.company.id, p)} /><PlanPanel company={data.company} onSave={p => update('companies', data.company.id, p)} /></>} /> : <p className="text-gray-500">Laden...</p>}
    </DashboardShell>
  )
}

export default function Settings() {
  const session = useSession()
  if (!session) return <Loading />
  if (session.isCompany) return <CompanySettings session={session} />

  return (
    <div className="min-h-screen bg-gray-50 p-4 pb-28">
      <div className="mx-auto max-w-5xl">
        <header className="mb-5 flex items-center gap-3">
          <Link href="/profile" aria-label="Terug" className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center"><Icon name="back" /></Link>
          <h1 className="text-2xl font-semibold tracking-tight">Instellingen</h1>
        </header>
        <Panels session={session} />
      </div>
    </div>
  )
}
