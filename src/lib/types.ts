export interface CandidateRow {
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
  companies?: { name: string } | null
}

export interface IdealRow {
  id: string
  name: string
  skills: string[]
  experience_level: string
}

export const REMOTE_LABEL: Record<string, string> = { remote: 'Remote', hybrid: 'Hybride', onsite: 'Op kantoor' }

export const splitSkills = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean)

export function salaryText(min: number | null, max: number | null) {
  const f = (n: number) => `€${n.toLocaleString('nl-NL')}`
  if (min && max) return `${f(min)} - ${f(max)}`
  return min ? `vanaf ${f(min)}` : max ? `tot ${f(max)}` : 'Salaris in overleg'
}
