/* eslint-disable @typescript-eslint/no-explicit-any */
// Stand-in for Supabase so the hosted app is clickable before a database exists.
// Covers only the calls this app makes; delete once demo mode is no longer wanted.
import { stageStamps } from '@/lib/ratios'

type Row = Record<string, any>

const KEY = 'fb-demo-v5'
const ROLE = 'fb-demo-role'
const now = () => new Date().toISOString()
const uid = () => Math.random().toString(36).slice(2)

const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString()

function seed(): Record<string, Row[]> {
  const vac = (id: string, company_id: string, title: string, skills: string[], min: number, max: number, location: string, remote_type: string, experience_level: string, age: number, description: string) =>
    ({ id, company_id, title, description, skills, must_have_skills: skills.slice(0, 1), location, remote_type, salary_min: min, salary_max: max, experience_level, contract_type: 'vast', status: 'active', created_at: ago(age), media: media(Number(id.slice(1))) })
  // Sample material: odd vacancies open with a video
  const media = (n: number) => [...(n % 2 ? [`/videos/kantoor${((n >> 1) % 2) + 1}.mp4`] : []), `/photos/p${(n % 8) + 1}.jpg`, `/photos/p${((n + 3) % 8) + 1}.jpg`]
  const company = (id: string, name: string, description: string) => ({ id, name, description, website: null })

  const vacancies = [
    vac('v1', 'c1', 'Senior Frontend Developer', ['React', 'TypeScript', 'Next.js'], 4500, 6000, 'Amsterdam', 'hybrid', 'senior', 3, 'Bouw de toekomst van e-commerce. Werken met een team van 8 developers aan een platform met 2M gebruikers.'),
    vac('v2', 'c1', 'Frontend Developer', ['React', 'TypeScript'], 3800, 5000, 'Amsterdam', 'hybrid', 'medior', 26, 'Werk aan ons klantportaal: van design tot productie, in korte sprints.'),
    vac('v3', 'c1', 'UX Designer', ['Figma', 'User Research'], 3600, 4800, 'Amsterdam', 'hybrid', 'medior', 20, 'Je onderzoekt, ontwerpt en test samen met developers en klanten.'),
    vac('v4', 'c1', 'Backend Developer', ['Node.js', 'PostgreSQL', 'AWS'], 4300, 5800, 'Amsterdam', 'hybrid', 'medior', 25, 'Ontwerp API’s die piekverkeer aankunnen.'),
    vac('v5', 'c2', 'Fullstack Engineer', ['Python', 'React', 'PostgreSQL'], 4200, 5500, 'Remote', 'remote', 'medior', 1, 'Scale onze data pipeline. Van 1M naar 10M events per dag.'),
    vac('v6', 'c3', 'Product Designer', ['Figma', 'User Research'], 3800, 5000, 'Rotterdam', 'hybrid', 'medior', 5, 'Design producten die mensen écht gebruiken. Directe impact op 500k users.'),
    vac('v7', 'c4', 'Cloud Engineer', ['Go', 'Kubernetes', 'AWS'], 4800, 6200, 'Utrecht', 'hybrid', 'senior', 2, 'Bouw infrastructure die nooit down gaat. 99.99% uptime is ons doel.'),
    vac('v8', 'c5', 'ML Engineer', ['Python', 'PyTorch', 'MLOps'], 5000, 7000, 'Amsterdam', 'remote', 'senior', 4, 'Train models die de industrie veranderen. Series A, 20 personen.'),
    vac('v9', 'c2', 'Junior Data Analyst', ['SQL', 'Python'], 2800, 3600, 'Den Haag', 'hybrid', 'junior', 8, 'Maak van ruwe data dashboards waar teams op sturen.'),
    vac('v10', 'c3', 'React Native Developer', ['React', 'TypeScript'], 4000, 5200, 'Eindhoven', 'onsite', 'medior', 9, 'Bouw onze mobiele app voor 100k gebruikers.'),
  ]

  // name, skills, level, city, vacancy, stage, days since match
  const people: [string, string[], string, string, string, string, number][] = [
    ['Mark Jansen', ['Python', 'React', 'PostgreSQL'], 'senior', 'Utrecht', 'v1', 'matched', 0.2],
    ['Sophie Bakker', ['Figma', 'User Research'], 'medior', 'Haarlem', 'v3', 'shortlist', 1],
    ['Tom Hendriks', ['Node.js', 'PostgreSQL', 'AWS'], 'medior', 'Amersfoort', 'v4', 'interview', 3],
    ['Emma Visser', ['Vue.js', 'JavaScript'], 'junior', 'Leiden', 'v2', 'matched', 2],
    ['Daan de Boer', ['React', 'TypeScript', 'Next.js'], 'senior', 'Amsterdam', 'v1', 'interview', 6],
    ['Noor el Amrani', ['React', 'TypeScript', 'Tailwind CSS'], 'medior', 'Amsterdam', 'v2', 'shortlist', 4],
    ['Lucas Peters', ['Java', 'PostgreSQL'], 'medior', 'Zaandam', 'v4', 'rejected', 11],
    ['Julia Smit', ['Figma', 'Prototyping'], 'junior', 'Almere', 'v3', 'matched', 8],
    ['Finn Mulder', ['React', 'JavaScript', 'CSS'], 'medior', 'Hilversum', 'v2', 'hired', 8],
    ['Sara Yilmaz', ['Node.js', 'TypeScript', 'AWS'], 'senior', 'Rotterdam', 'v4', 'shortlist', 16],
    ['Bram Kuipers', ['Angular', 'TypeScript'], 'senior', 'Alkmaar', 'v1', 'matched', 41],
    ['Mila Vos', ['User Research', 'Figma'], 'senior', 'Amsterdam', 'v3', 'offer', 38],
  ]
  const candidate = (id: string, user_id: string, name: string, skills: string[], experience_level: string, location: string) =>
    ({ id, user_id, name, skills, experience_level, remote_preference: 'hybrid', salary_min: experience_level === 'junior' ? 3000 : experience_level === 'medior' ? 3900 : 4600, salary_max: experience_level === 'junior' ? 3800 : experience_level === 'medior' ? 5200 : 6200, location, summary: `${name.split(' ')[0]} werkt graag in een klein team en is sterk in ${skills.slice(0, 2).join(' en ')}.`, photo_url: null, linkedin_url: null, cv_url: null })

  const message = (id: string, match_id: string, sender_id: string, content: string, days: number, seen = true) =>
    ({ id, match_id, sender_id, content, read: seen, created_at: ago(days) })

  return {
    users: [
      { id: 'demo-candidate', role: 'candidate', onboarding_completed: true },
      { id: 'demo-company', role: 'company_admin', onboarding_completed: true },
    ],
    companies: [
      company('c1', 'TechCorp', 'E-commerce platform uit Amsterdam met 60 collega’s. Veel autonomie, weinig meetings.'),
      company('c2', 'DataFlow', 'Data-infrastructuur voor scale-ups. Remote first.'),
      company('c3', 'DesignLab', 'Productstudio in Rotterdam.'),
      company('c4', 'CloudScale', 'Managed cloud voor bedrijven die niet offline mogen.'),
      company('c5', 'AIStartup', 'Series A, 20 mensen, toegepaste machine learning.'),
    ],
    company_members: [{ id: 'm1', company_id: 'c1', user_id: 'demo-company' }],
    candidates: [
      { ...candidate('k0', 'demo-candidate', 'Lisa de Vries', ['React', 'TypeScript', 'Next.js', 'Tailwind CSS'], 'medior', 'Amsterdam'), summary: 'Frontend developer met 4 jaar ervaring. Bouwt graag snelle en gebruiksvriendelijke webapplicaties.' },
      ...people.map(([name, skills, level, city], i) => candidate(`k${i + 1}`, `u${i + 1}`, name, skills, level, city)),
    ],
    vacancies,
    swipes: [
      ...people.map((p, i) => ({ id: `s${i}`, candidate_id: `k${i + 1}`, vacancy_id: p[4], direction: 'right', created_at: ago(p[6]) })),
      ...Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, candidate_id: `o${i}`, vacancy_id: `v${(i % 4) + 1}`, direction: 'left', created_at: ago(i) })),
      { id: 'me0', candidate_id: 'k0', vacancy_id: 'v10', direction: 'right', created_at: ago(1) },
      { id: 'me1', candidate_id: 'k0', vacancy_id: 'v9', direction: 'left', created_at: ago(1) },
      { id: 'me2', candidate_id: 'k0', vacancy_id: 'v3', direction: 'left', created_at: ago(2) },
    ],
    matches: [
      { id: 'x0', candidate_id: 'k0', vacancy_id: 'v10', status: 'matched', matched_at: ago(1) },
      ...people.map((p, i) => ({
        id: `x${i + 1}`, candidate_id: `k${i + 1}`, vacancy_id: p[4], status: p[5], matched_at: ago(p[6]),
        ...stageStamps({}, p[5], ago(p[6] / 2)),
        // Lucas was declined after being shortlisted
        ...(p[5] === 'rejected' ? { shortlisted_at: ago(p[6] / 2) } : {}),
      })),
    ],
    messages: [
      message('b0', 'x0', 'u-designlab', 'Hoi Lisa, leuk dat je interesse hebt! Zullen we deze week bellen?', 0.3, false),
      message('b1', 'x1', 'u1', 'Hoi! Ik hoor graag meer over de rol.', 0.1, false),
      message('b2', 'x3', 'demo-company', 'Hoi Tom, heb je donderdag tijd voor een kennismaking?', 2),
      message('b3', 'x3', 'u3', 'Ja, na 14:00 schikt goed.', 1.8, false),
      message('b4', 'x5', 'demo-company', 'Leuk gesprek vanochtend, we plannen de tweede ronde.', 3),
      message('b5', 'x9', 'u9', 'Super, ik kijk uit naar de start!', 20),
    ],
    ideal_candidates: [],
    saved_vacancies: [{ id: 'f1', candidate_id: 'k0', vacancy_id: 'v8', created_at: ago(1) }],
    match_notes: [{ match_id: 'x5', note: 'Sterk op architectuur. Salaris bespreken.' }],
  }
}

const read = (): Record<string, Row[]> => JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? seed()
const write = (db: Record<string, Row[]>) => localStorage.setItem(KEY, JSON.stringify(db))

export function enterDemo(role: 'candidate' | 'company') {
  localStorage.setItem(ROLE, role)
  localStorage.setItem('workstr-role', role)
}

// The embedded relations the app selects
function embed(db: Record<string, Row[]>, table: string, r: Row): Row {
  const one = (t: string, id: string) => db[t].find(x => x.id === id)
  if (table === 'vacancies') return { ...r, companies: one('companies', r.company_id) }
  if (table === 'matches')
    return {
      ...r,
      candidates: one('candidates', r.candidate_id),
      vacancies: embed(db, 'vacancies', one('vacancies', r.vacancy_id)!),
      messages: db.messages.filter(m => m.match_id === r.id),
    }
  return r
}

function query(table: string) {
  let op = 'select'
  let payload: Row = {}
  let single = false
  let conflict = ''
  let sort: [string, boolean] | null = null
  const filters: [string, unknown][] = []

  function run() {
    const db = read()
    const hit = (r: Row) => filters.every(([k, v]) => r[k] === v)
    let rows: Row[]
    const existing = op === 'upsert' ? db[table].find(r => r[conflict] === payload[conflict]) : undefined
    if (existing) {
      rows = [Object.assign(existing, payload)]
    } else if (op === 'insert' || op === 'upsert') {
      const defaults: Row =
        table === 'vacancies' ? { status: 'active', media: [] }
        : table === 'candidates' ? { experience_level: 'medior', remote_preference: 'hybrid', skills: [] }
        : table === 'messages' ? { read: false }
        : {}
      const row: Row = { id: uid(), created_at: now(), ...defaults, ...payload }
      db[table].push(row)
      // Same as the database trigger: a right swipe creates the match
      if (table === 'swipes' && row.direction === 'right')
        db.matches.push({ id: uid(), candidate_id: row.candidate_id, vacancy_id: row.vacancy_id, status: 'matched', matched_at: now() })
      rows = [row]
    } else {
      rows = db[table].filter(hit)
      if (op === 'update') rows.forEach(r => Object.assign(r, payload, table === 'matches' && payload.status ? stageStamps(r, payload.status) : {}))
      if (op === 'delete') db[table] = db[table].filter(r => !hit(r))
    }
    if (op !== 'select') write(db)
    if (sort) {
      const [key, asc] = sort
      rows = [...rows].sort((a, b) => String(a[key]).localeCompare(String(b[key])) * (asc ? 1 : -1))
    }
    const data = rows.map(r => embed(db, table, r))
    return { data: single ? (data[0] ?? null) : data, count: data.length, error: null }
  }

  const q: any = {
    select: () => q,
    insert: (p: Row) => ((op = 'insert'), (payload = p), q),
    upsert: (p: Row, o: { onConflict: string }) => ((op = 'upsert'), (payload = p), (conflict = o.onConflict), q),
    update: (p: Row) => ((op = 'update'), (payload = p), q),
    delete: () => ((op = 'delete'), q),
    eq: (k: string, v: unknown) => (filters.push([k, v]), q),
    order: (k: string, o?: { ascending?: boolean }) => ((sort = [k, o?.ascending ?? true]), q),
    // Only used to take the first row, followed by maybeSingle()
    limit: () => q,
    single: () => ((single = true), q),
    maybeSingle: () => ((single = true), q),
    then: (ok: (v: unknown) => unknown, fail?: (e: unknown) => unknown) => new Promise(res => res(run())).then(ok, fail),
  }
  return q
}

const me = () => {
  const role = localStorage.getItem(ROLE)
  return role ? { id: `demo-${role}`, email: `${role}@demo.invalid`, user_metadata: {} } : null
}
const refuse = async () => ({ data: { user: null, session: null }, error: { message: 'Dit is de demo: kies op de startpagina een rol.' } })
const channel: any = { on: () => channel, subscribe: () => channel }

export const demoClient = {
  from: query,
  channel: () => channel,
  removeChannel: () => {},
  rpc: (name: string, args?: { p_match_id: string }) =>
    Promise.resolve().then(() => {
      const db = read()
      if (name === 'vacancy_stats')
        return {
          // Like the SQL function: only the company's own vacancies
          data: db.vacancies.filter(v => db.company_members.some(c => c.company_id === v.company_id && c.user_id === me()?.id)).map(v => {
            const seen = db.swipes.filter(s => s.vacancy_id === v.id)
            return { vacancy_id: v.id, seen: seen.length, liked: seen.filter(s => s.direction === 'right').length }
          }),
          error: null,
        }
      db.messages.filter(m => m.match_id === args?.p_match_id && m.sender_id !== me()?.id).forEach(m => (m.read = true))
      write(db)
      return { data: null, error: null }
    }),
  auth: {
    getUser: async () => ({ data: { user: me() }, error: null }),
    signInWithPassword: refuse,
    signUp: refuse,
    signInWithOAuth: refuse,
    updateUser: async () => ({ error: { message: 'Niet beschikbaar in de demo.' } }),
    signOut: async () => {
      localStorage.removeItem(ROLE)
      return { error: null }
    },
  },
}
