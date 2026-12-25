// src/lib/matching/engine.ts
// Complete matching engine met skills inference en ideal candidates

import { distanceKm, limits } from '../fit'
import { calculateSkillMatch } from './skills-graph'
import { calculateIdealCandidateScore, IdealCandidate } from './ideal-candidates'

interface Candidate {
  id: string
  skills: string[]
  experienceLevel: string
  salaryMin?: number
  salaryMax?: number
  remotePreference: string
  location?: string
  maxTravel?: number
  summary?: string
}

interface Vacancy {
  id: string
  skills: string[]
  mustHaveSkills: string[]
  experienceLevel: string
  salaryMin?: number
  salaryMax?: number
  remoteType: string
  location?: string
  description?: string
  idealCandidates?: IdealCandidate[]
}

interface MatchResult {
  score: number
  breakdown: {
    skills: number
    skillsDetail: unknown[]
    experience: number
    remote: number
    salary: number
    idealMatch: number
  }
  explanation: string[]
  blockers: string[]
  distance: number | null
}

export function calculateMatch(candidate: Candidate, vacancy: Vacancy): MatchResult {
  const explanation: string[] = []

  // 1. Skills match met inference
  const skillsResult = calculateSkillMatch(
    candidate.skills,
    vacancy.skills,
    vacancy.mustHaveSkills
  )
  const skillsScore = skillsResult.score

  // Voeg uitleg toe
  const directMatches = skillsResult.breakdown.filter(b => b.match === 'direct')
  const inferredMatches = skillsResult.breakdown.filter(b => b.match === 'inferred')
  const missingSkills = skillsResult.breakdown.filter(b => b.match === 'missing' && b.isMustHave)

  if (directMatches.length > 0) {
    explanation.push(`Directe match: ${directMatches.map(m => m.skill).join(', ')}`)
  }
  if (inferredMatches.length > 0) {
    explanation.push(`Gerelateerde skills: ${inferredMatches.map(m => `${m.skill} (via ${m.inferredFrom})`).join(', ')}`)
  }
  if (missingSkills.length > 0) {
    explanation.push(`Mist must-have: ${missingSkills.map(m => m.skill).join(', ')}`)
  }

  // 2. Experience match
  const levels = { junior: 1, medior: 2, senior: 3 }
  const candidateLevel = levels[candidate.experienceLevel as keyof typeof levels] || 2
  const vacancyLevel = levels[vacancy.experienceLevel as keyof typeof levels] || 2
  const levelDiff = Math.abs(candidateLevel - vacancyLevel)
  const experienceScore = levelDiff === 0 ? 1 : levelDiff === 1 ? 0.7 : 0.4

  if (levelDiff === 0) {
    explanation.push('Ervaringsniveau matcht')
  } else if (levelDiff === 1) {
    explanation.push('Ervaringsniveau is dichtbij')
  }

  // 3. Remote match
  const remoteScore = candidate.remotePreference === vacancy.remoteType ? 1 :
    vacancy.remoteType === 'remote' ? 0.9 : 0.6

  // 4. Salary overlap
  const salaryScore = calculateSalaryOverlap(
    candidate.salaryMin, candidate.salaryMax,
    vacancy.salaryMin, vacancy.salaryMax
  )

  // 5. Ideal candidates match
  let idealScore = 0.5 // Neutraal
  if (vacancy.idealCandidates && vacancy.idealCandidates.length > 0) {
    const idealResult = calculateIdealCandidateScore(candidate, vacancy.idealCandidates)
    idealScore = idealResult.score
    if (idealScore > 0.8) {
      explanation.push('Lijkt sterk op ideale kandidaten')
    }
  }

  // Gewogen totaal
  // Als geen ideal candidates, herverdeel gewicht
  const hasIdeals = vacancy.idealCandidates && vacancy.idealCandidates.length > 0
  const distance = distanceKm(candidate.location, vacancy.location)
  // Closer is better; unknown places stay neutral
  const travel = vacancy.remoteType === 'remote' ? 1 : distance === null ? 0.6 : Math.max(0, 1 - distance / ((candidate.maxTravel ?? 50) * 2))

  const base =
    skillsScore * 0.55 +
    experienceScore * 0.15 +
    ((remoteScore + travel) / 2) * 0.15 +
    salaryScore * 0.15
  const total = (hasIdeals ? base * 0.7 + idealScore * 0.3 : base) * 100

  const { cap, blockers } = limits({
    skills: skillsScore,
    asksSkills: vacancy.skills.length > 0,
    missingMustHave: missingSkills.map(m => m.skill),
    distance,
    maxTravel: candidate.maxTravel ?? 50,
    remoteType: vacancy.remoteType,
    remotePreference: candidate.remotePreference,
    wanted: candidate.salaryMin,
    offered: vacancy.salaryMax,
  })
  if (distance !== null && vacancy.remoteType !== 'remote' && distance <= (candidate.maxTravel ?? 50)) explanation.push(`${distance} km reizen, binnen jouw grens`)

  return {
    score: Math.round(Math.min(total, cap) * 10) / 10,
    breakdown: {
      skills: Math.round(skillsScore * 100),
      skillsDetail: skillsResult.breakdown,
      experience: Math.round(experienceScore * 100),
      remote: Math.round(((remoteScore + travel) / 2) * 100),
      salary: Math.round(salaryScore * 100),
      idealMatch: Math.round(idealScore * 100),
    },
    explanation,
    blockers,
    distance,
  }
}

function calculateSalaryOverlap(
  cMin?: number, cMax?: number,
  vMin?: number, vMax?: number
): number {
  if (!cMin || !vMin) return 0.5
  
  const overlapStart = Math.max(cMin, vMin)
  const overlapEnd = Math.min(cMax || cMin + 1000, vMax || vMin + 1000)
  
  if (overlapEnd < overlapStart) return 0.2
  
  const overlap = overlapEnd - overlapStart
  const range = (cMax || cMin + 1000) - cMin
  
  return Math.min(overlap / range, 1)
}

export type { Candidate, Vacancy, MatchResult }
