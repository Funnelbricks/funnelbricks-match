import { calculateMatch } from './matching/engine'
import type { CandidateRow, IdealRow, VacancyRow } from './types'

export function matchDetail(c: CandidateRow, v: VacancyRow, ideals: IdealRow[] = []) {
  const result = calculateMatch(
      {
        id: c.id,
        skills: c.skills ?? [],
        experienceLevel: c.experience_level,
        salaryMin: c.salary_min ?? undefined,
        salaryMax: c.salary_max ?? undefined,
        remotePreference: c.remote_preference,
        location: c.location ?? undefined,
        maxTravel: c.max_travel_km,
      },
      {
        id: v.id,
        skills: v.skills ?? [],
        mustHaveSkills: v.must_have_skills ?? [],
        experienceLevel: v.experience_level,
        salaryMin: v.salary_min ?? undefined,
        salaryMax: v.salary_max ?? undefined,
        remoteType: v.remote_type,
        location: v.location ?? undefined,
        idealCandidates: ideals.map(i => ({ id: i.id, skills: i.skills, experienceLevel: i.experience_level })),
      },
    )
  return {
    ...result,
    score: Math.round(result.score),
    skillsDetail: result.breakdown.skillsDetail as { skill: string; match: 'direct' | 'inferred' | 'missing'; isMustHave: boolean }[],
  }
}

export const matchScore = (c: CandidateRow, v: VacancyRow, ideals: IdealRow[] = []) => matchDetail(c, v, ideals).score
