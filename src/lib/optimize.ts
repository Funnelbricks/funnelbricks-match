// No imports: the node test loads this file directly.
export interface OptimizeVacancy {
  title: string
  description: string | null
  skills: string[] | null
  must_have_skills: string[] | null
  location: string | null
  remote_type: string
  salary_min: number | null
  salary_max: number | null
  contract_type?: string
}

export interface Suggestion {
  id: string
  label: string
  why: string
  apply: (v: OptimizeVacancy) => Partial<OptimizeVacancy>
}

export interface Context {
  /** Candidates this company can see (they matched). */
  candidates: { skills: string[] | null; salary_min: number | null }[]
  related: (skill: string) => string[]
  norm: (skill: string) => string
}

const KNOWN = ['React', 'TypeScript', 'JavaScript', 'Next.js', 'Node.js', 'Python', 'Java', 'Go', 'SQL', 'PostgreSQL', 'AWS', 'Docker', 'Kubernetes', 'Figma', 'User Research', 'Prototyping', 'PyTorch', 'MLOps', 'UI Design', 'UX Design', 'CSS', 'Tailwind CSS', 'Vue.js', 'Angular']

const pretty = (skill: string) => KNOWN.find(k => k.toLowerCase() === skill.toLowerCase()) ?? skill.replace(/\b\w/g, c => c.toUpperCase())

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]

/** Skills worth adding: named in the text, closely related, or common among matched candidates. */
function skillIdeas(v: OptimizeVacancy, ctx: Context) {
  const have = new Set((v.skills ?? []).map(ctx.norm))
  const text = `${v.title} ${v.description ?? ''}`.toLowerCase()
  const ideas = new Map<string, string>()
  const add = (skill: string, why: string) => {
    if (!have.has(ctx.norm(skill)) && ![...ideas.keys()].some(k => ctx.norm(k) === ctx.norm(skill))) ideas.set(pretty(skill), why)
  }
  for (const skill of KNOWN) {
    const word = skill.toLowerCase().replace(/[.+]/g, '\\$&')
    // "go" is also a Dutch and English word, too noisy to read from prose
    if (skill !== 'Go' && new RegExp(`(^|[^a-z])${word}($|[^a-z])`).test(text)) add(skill, 'Staat in je tekst, maar niet bij de skills')
  }
  for (const skill of v.skills ?? []) for (const rel of ctx.related(skill).slice(0, 2)) add(rel, `Verwant aan ${skill}`)
  const count = new Map<string, number>()
  const relevant = ctx.candidates.filter(c => (c.skills ?? []).some(s => have.has(ctx.norm(s))))
  relevant.forEach(c => (c.skills ?? []).forEach(s => count.set(s, (count.get(s) ?? 0) + 1)))
  for (const [skill, n] of count) if (n >= 2) add(skill, `${n} van je kandidaten hebben dit ook`)
  return [...ideas].slice(0, 3)
}

export function analyse(v: OptimizeVacancy, ctx: Context) {
  const suggestions: Suggestion[] = []
  const skills = v.skills ?? []
  const must = v.must_have_skills ?? []
  const text = v.description ?? ''
  let score = 0

  if (v.title.length >= 8 && v.title.length <= 60 && !/!/.test(v.title)) score += 10

  if (text.length >= 250) score += 25
  else {
    score += Math.round((text.length / 250) * 15)
    suggestions.push({
      id: 'text',
      label: 'Tekst aanvullen met een vaste opbouw',
      why: `Nu ${text.length} tekens. Kandidaten willen weten wat ze meebrengen en wat ze krijgen.`,
      apply: now => {
        const money = now.salary_min && now.salary_max ? `• €${now.salary_min} - €${now.salary_max} per maand\n` : ''
        const where = now.remote_type === 'remote' ? 'Volledig remote' : `${now.remote_type === 'hybrid' ? 'Hybride' : 'Op kantoor'}${now.location ? ` in ${now.location}` : ''}`
        const bring = (now.skills ?? []).map(s => `• ${s}`).join('\n')
        return { description: `${now.description ?? ''}\n\nWat je meebrengt\n${bring}\n\nWat je krijgt\n${money}• ${where}\n• Direct contact: na een match chat je meteen met ons\n\nReageren\nSwipe naar rechts als dit bij je past. Een motivatiebrief is niet nodig.`.trim() }
      },
    })
  }

  score += Math.min(25, Math.round((skills.length / 4) * 25))
  // Four skills is enough; asking for more only narrows the pool, and the list would never be "done"
  if (skills.length < 4) {
    for (const [skill, why] of skillIdeas(v, ctx).slice(0, 4 - skills.length)) {
      suggestions.push({ id: `skill:${skill}`, label: `Skill toevoegen: ${skill}`, why, apply: now => ({ skills: [...(now.skills ?? []), skill] }) })
    }
  }

  if (must.length >= 1 && must.length <= 3) score += 15
  else if (must.length > 3) {
    suggestions.push({ id: 'must', label: 'Minder must-haves (houd er 2)', why: 'Elke extra eis sluit goede kandidaten uit.', apply: now => ({ must_have_skills: (now.must_have_skills ?? []).slice(0, 2) }) })
  } else if (skills.length) {
    suggestions.push({ id: 'must', label: `Maak ${skills[0]} een must-have`, why: 'Zonder must-have kan de score niet onderscheiden.', apply: () => ({ must_have_skills: [skills[0]] }) })
  }

  const wishes = ctx.candidates.flatMap(c => (c.salary_min ? [c.salary_min] : []))
  const wish = wishes.length ? median(wishes) : null
  if (!v.salary_min || !v.salary_max) {
    const min = v.salary_min ?? wish ?? 3500
    suggestions.push({ id: 'salary', label: `Salaris tonen: €${min} - €${min + 1200}`, why: 'Vacatures zonder salaris worden vaker overgeslagen.', apply: () => ({ salary_min: min, salary_max: min + 1200 }) })
  } else if (wish && v.salary_max < wish + 500) {
    score += 10
    suggestions.push({ id: 'salary', label: `Maximum salaris naar €${wish + 800}`, why: `De helft van je kandidaten vraagt minimaal €${wish}.`, apply: () => ({ salary_max: wish + 800 }) })
  } else score += 20

  if (v.location) score += 5
  return { score: Math.min(100, score), suggestions }
}

/** The vacancy after applying the chosen suggestions, one after the other. */
export function applyAll(v: OptimizeVacancy, chosen: Suggestion[]) {
  // Text last, so it lists the skills that were just added
  const ordered = [...chosen].sort((a, b) => Number(a.id === 'text') - Number(b.id === 'text'))
  let next = v
  const patch: Partial<OptimizeVacancy> = {}
  for (const s of ordered) {
    const change = s.apply(next)
    Object.assign(patch, change)
    next = { ...next, ...change }
  }
  return { next, patch }
}

/** Trust boundary: a language model answers, we only accept a sane description. */
export function cleanRewrite(value: unknown) {
  const text = typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : ''
  return text.length >= 80 && text.length <= 4000 ? text : null
}
