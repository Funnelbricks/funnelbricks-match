import { normalizeSkill } from './skills-graph'

// src/lib/matching/ideal-candidates.ts
// Ideal Candidates - leer van voorbeelden

export interface IdealCandidate {
  id: string
  skills: string[]
  experienceLevel: string
  summary?: string
}

interface CandidateProfile {
  skills: string[]
  experienceLevel: string
  summary?: string
}

// Bereken similarity met ideal candidates
export function calculateIdealCandidateScore(
  candidate: CandidateProfile,
  idealCandidates: IdealCandidate[]
): { score: number; bestMatch?: string } {
  if (idealCandidates.length === 0) {
    return { score: 0.5 } // Neutraal als geen idealen
  }

  let bestScore = 0
  let bestMatchId: string | undefined

  for (const ideal of idealCandidates) {
    const score = compareToIdeal(candidate, ideal)
    if (score > bestScore) {
      bestScore = score
      bestMatchId = ideal.id
    }
  }

  return { score: bestScore, bestMatch: bestMatchId }
}

function compareToIdeal(
  candidate: CandidateProfile,
  ideal: IdealCandidate
): number {
  // Skills overlap
  const candidateSkills = new Set(candidate.skills.map(normalizeSkill))
  const idealSkills = ideal.skills.map(normalizeSkill)
  
  const overlap = idealSkills.filter(s => candidateSkills.has(s)).length
  const skillsScore = idealSkills.length > 0 
    ? overlap / idealSkills.length 
    : 0.5

  // Experience level match
  const levels = { junior: 1, medior: 2, senior: 3 }
  const candidateLevel = levels[candidate.experienceLevel as keyof typeof levels] || 2
  const idealLevel = levels[ideal.experienceLevel as keyof typeof levels] || 2
  const levelDiff = Math.abs(candidateLevel - idealLevel)
  const levelScore = levelDiff === 0 ? 1 : levelDiff === 1 ? 0.7 : 0.4

  // Gewogen score
  return skillsScore * 0.7 + levelScore * 0.3
}

// Genereer "ideal profile" uit meerdere kandidaten
export function generateIdealProfile(
  idealCandidates: IdealCandidate[]
): { skills: string[]; experienceLevel: string } {
  if (idealCandidates.length === 0) {
    return { skills: [], experienceLevel: 'medior' }
  }

  // Tel skill frequentie
  const skillCount: Record<string, number> = {}
  for (const candidate of idealCandidates) {
    for (const skill of candidate.skills) {
      const normalized = skill.toLowerCase()
      skillCount[normalized] = (skillCount[normalized] || 0) + 1
    }
  }

  // Skills die in meerderheid voorkomen
  const threshold = idealCandidates.length / 2
  const commonSkills = Object.entries(skillCount)
    .filter(([_, count]) => count >= threshold)
    .map(([skill]) => skill)

  // Meest voorkomende experience level
  const levelCount: Record<string, number> = {}
  for (const candidate of idealCandidates) {
    levelCount[candidate.experienceLevel] = (levelCount[candidate.experienceLevel] || 0) + 1
  }
  const commonLevel = Object.entries(levelCount)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'medior'

  return { skills: commonSkills, experienceLevel: commonLevel }
}
