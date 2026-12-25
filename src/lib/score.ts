import { calculateMatch } from './matching/engine'
import type { CandidateRow, IdealRow, VacancyRow } from './types'

export function matchScore(c: CandidateRow, v: VacancyRow, ideals: IdealRow[] = []) {
  return Math.round(
    calculateMatch(
      {
        id: c.id,
        skills: c.skills ?? [],
        experienceLevel: c.experience_level,
        salaryMin: c.salary_min ?? undefined,
        salaryMax: c.salary_max ?? undefined,
        remotePreference: c.remote_preference,
      },
      {
        id: v.id,
        skills: v.skills ?? [],
        mustHaveSkills: v.must_have_skills ?? [],
        experienceLevel: v.experience_level,
        salaryMin: v.salary_min ?? undefined,
        salaryMax: v.salary_max ?? undefined,
        remoteType: v.remote_type,
        idealCandidates: ideals.map(i => ({ id: i.id, skills: i.skills, experienceLevel: i.experience_level })),
      },
    ).score,
  )
}
