/* eslint-disable @typescript-eslint/no-explicit-any */
// Stand-in for Supabase so the hosted app is clickable before a database exists.
// Covers only the calls this app makes; delete once demo mode is no longer wanted.
type Row = Record<string, any>

const KEY = 'fb-demo-v1'
const ROLE = 'fb-demo-role'
const now = () => new Date().toISOString()
const uid = () => Math.random().toString(36).slice(2)

function seed(): Record<string, Row[]> {
  const vac = (id: string, company_id: string, title: string, skills: string[], min: number, max: number, location: string, description: string) =>
    ({ id, company_id, title, description, skills, must_have_skills: skills.slice(0, 1), location, remote_type: 'hybrid', salary_min: min, salary_max: max, experience_level: 'medior', status: 'active', created_at: now() })
  const cand = (id: string, user_id: string, name: string, skills: string[], experience_level = 'medior') =>
    ({ id, user_id, name, skills, experience_level, remote_preference: 'hybrid', salary_min: 3800, salary_max: 5000, location: 'Amsterdam', summary: 'Voorbeeldprofiel.', photo_url: null, linkedin_url: null, cv_url: null })
  return {
    users: [
      { id: 'demo-candidate', role: 'candidate', onboarding_completed: true },
      { id: 'demo-company', role: 'company_admin', onboarding_completed: true },
    ],
    companies: [{ id: 'c1', name: 'Voorbeeld BV' }, { id: 'c2', name: 'DataFlow (voorbeeld)' }],
    company_members: [{ id: 'm1', company_id: 'c1', user_id: 'demo-company' }],
    candidates: [
      cand('k1', 'demo-candidate', 'Lisa de Vries', ['React', 'TypeScript', 'Next.js']),
      cand('k2', 'u2', 'Mark Jansen', ['Python', 'React', 'PostgreSQL'], 'senior'),
      cand('k3', 'u3', 'Sophie Bakker', ['Figma', 'User Research']),
    ],
    vacancies: [
      vac('v1', 'c1', 'Frontend Developer', ['React', 'TypeScript'], 4000, 5500, 'Amsterdam', 'Bouw mee aan ons klantportaal in een klein team.'),
      vac('v2', 'c1', 'Product Designer', ['Figma', 'User Research'], 3800, 5000, 'Rotterdam', 'Ontwerp producten die mensen dagelijks gebruiken.'),
      vac('v3', 'c2', 'Backend Developer', ['Node.js', 'PostgreSQL'], 4500, 6000, 'Utrecht', 'Schaal onze datapipeline.'),
      vac('v4', 'c2', 'Fullstack Engineer', ['Python', 'React'], 4200, 5500, 'Remote', 'Van API tot interface.'),
    ],
    swipes: [],
    matches: [
      { id: 'x1', candidate_id: 'k2', vacancy_id: 'v1', status: 'matched', matched_at: now() },
      { id: 'x2', candidate_id: 'k3', vacancy_id: 'v2', status: 'matched', matched_at: now() },
    ],
    messages: [{ id: 'b1', match_id: 'x1', sender_id: 'u2', content: 'Hoi! Ik hoor graag meer over de rol.', read: false, created_at: now() }],
    ideal_candidates: [],
  }
}

const read = (): Record<string, Row[]> => JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? seed()
const write = (db: Record<string, Row[]>) => localStorage.setItem(KEY, JSON.stringify(db))

export function enterDemo(role: 'candidate' | 'company') {
  localStorage.setItem(ROLE, role)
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
  let sort: [string, boolean] | null = null
  const filters: [string, unknown][] = []

  function run() {
    const db = read()
    const hit = (r: Row) => filters.every(([k, v]) => r[k] === v)
    let rows: Row[]
    const existing = op === 'upsert' ? db[table].find(r => r.user_id === payload.user_id) : undefined
    if (existing) {
      rows = [Object.assign(existing, payload)]
    } else if (op === 'insert' || op === 'upsert') {
      const defaults: Row =
        table === 'vacancies' ? { status: 'active' }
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
      if (op === 'update') rows.forEach(r => Object.assign(r, payload))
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
    upsert: (p: Row) => ((op = 'upsert'), (payload = p), q),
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
  rpc: (_: string, { p_match_id }: { p_match_id: string }) =>
    Promise.resolve().then(() => {
      const db = read()
      db.messages.filter(m => m.match_id === p_match_id && m.sender_id !== me()?.id).forEach(m => (m.read = true))
      write(db)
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
