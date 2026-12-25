export interface CandidateRow {
  max_travel_km?: number
  id: string
  name: string
  photo_url: string | null
  summary: string | null
  skills: string[] | null
  experience_level: string
  salary_min: number | null
  salary_max: number | null
  remote_preference: string
  location: string | null
  linkedin_url: string | null
  cv_url: string | null
}

export interface VacancyRow {
  hook?: string | null
  questions?: string[]
  media?: string[]
  id: string
  company_id: string
  title: string
  description: string | null
  skills: string[] | null
  must_have_skills: string[] | null
  location: string | null
  remote_type: string
  salary_min: number | null
  salary_max: number | null
  experience_level: string
  status: string
  contract_type?: string
  created_at: string
  companies?: { name: string; description?: string | null; website?: string | null } | null
}

export interface IdealRow {
  id: string
  name: string
  skills: string[]
  experience_level: string
}

export const REMOTE_LABEL: Record<string, string> = { remote: 'Remote', hybrid: 'Hybride', onsite: 'Op kantoor' }

export const LEVEL_LABEL: Record<string, string> = { junior: 'Junior', medior: 'Medior', senior: 'Senior' }
export const CONTRACT_LABEL: Record<string, string> = { vast: 'Vast', tijdelijk: 'Tijdelijk', freelance: 'Freelance', stage: 'Stage' }

/** Pipeline stages, stored in matches.status */
export const STAGES = [
  ['matched', 'Nieuw'],
  ['shortlist', 'Shortlist'],
  ['interview', 'In gesprek'],
  ['offer', 'Aanbod'],
  ['hired', 'Aangenomen'],
  ['rejected', 'Afgewezen'],
] as const

export const STAGE_DOT: Record<string, string> = { matched: 'bg-green-500', shortlist: 'bg-purple-500', interview: 'bg-sky-600', offer: 'bg-amber-500', hired: 'bg-teal-600', rejected: 'bg-gray-400' }

export const initials = (name: string) => name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

export function ago(iso: string) {
  const min = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000))
  if (min < 60) return `${min} min`
  if (min < 1440) return `${Math.round(min / 60)} uur`
  const days = Math.round(min / 1440)
  return days === 1 ? '1 dag' : `${days} dagen`
}

export function greeting(hour = new Date().getHours()) {
  return hour < 12 ? 'Goedemorgen' : hour < 18 ? 'Goedemiddag' : 'Goedenavond'
}

export const splitSkills = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean)

export function salaryText(min: number | null, max: number | null) {
  const f = (n: number) => `€${n.toLocaleString('nl-NL')}`
  if (min && max) return `${f(min)} - ${f(max)}`
  return min ? `vanaf ${f(min)}` : max ? `tot ${f(max)}` : 'Salaris in overleg'
}
