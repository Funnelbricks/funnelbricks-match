// src/lib/matching/skills-graph.ts
// Skills inference - gerelateerde skills begrijpen

interface SkillRelation {
  skill: string
  related: string[]
  weight: number // 0-1, hoe sterk gerelateerd
}

// Skills graph - welke skills zijn gerelateerd
const SKILLS_GRAPH: Record<string, SkillRelation[]> = {
  // Frontend
  'react': [
    { skill: 'javascript', related: ['react'], weight: 0.9 },
    { skill: 'typescript', related: ['react'], weight: 0.85 },
    { skill: 'vue', related: ['react'], weight: 0.7 },
    { skill: 'angular', related: ['react'], weight: 0.6 },
    { skill: 'next.js', related: ['react'], weight: 0.9 },
    { skill: 'redux', related: ['react'], weight: 0.8 },
  ],
  'vue': [
    { skill: 'javascript', related: ['vue'], weight: 0.9 },
    { skill: 'react', related: ['vue'], weight: 0.7 },
    { skill: 'nuxt', related: ['vue'], weight: 0.9 },
  ],
  'angular': [
    { skill: 'typescript', related: ['angular'], weight: 0.9 },
    { skill: 'javascript', related: ['angular'], weight: 0.8 },
    { skill: 'react', related: ['angular'], weight: 0.6 },
  ],
  
  // Backend
  'python': [
    { skill: 'django', related: ['python'], weight: 0.9 },
    { skill: 'flask', related: ['python'], weight: 0.85 },
    { skill: 'fastapi', related: ['python'], weight: 0.85 },
    { skill: 'pandas', related: ['python'], weight: 0.7 },
    { skill: 'machine learning', related: ['python'], weight: 0.6 },
  ],
  'node.js': [
    { skill: 'javascript', related: ['node.js'], weight: 0.95 },
    { skill: 'typescript', related: ['node.js'], weight: 0.85 },
    { skill: 'express', related: ['node.js'], weight: 0.9 },
  ],
  'java': [
    { skill: 'spring', related: ['java'], weight: 0.9 },
    { skill: 'kotlin', related: ['java'], weight: 0.7 },
  ],
  
  // Data
  'sql': [
    { skill: 'postgresql', related: ['sql'], weight: 0.9 },
    { skill: 'mysql', related: ['sql'], weight: 0.9 },
    { skill: 'data analysis', related: ['sql'], weight: 0.6 },
  ],
  'machine learning': [
    { skill: 'python', related: ['machine learning'], weight: 0.8 },
    { skill: 'tensorflow', related: ['machine learning'], weight: 0.85 },
    { skill: 'pytorch', related: ['machine learning'], weight: 0.85 },
    { skill: 'data science', related: ['machine learning'], weight: 0.9 },
  ],
  
  // DevOps
  'docker': [
    { skill: 'kubernetes', related: ['docker'], weight: 0.7 },
    { skill: 'devops', related: ['docker'], weight: 0.8 },
    { skill: 'aws', related: ['docker'], weight: 0.5 },
  ],
  'kubernetes': [
    { skill: 'docker', related: ['kubernetes'], weight: 0.8 },
    { skill: 'devops', related: ['kubernetes'], weight: 0.85 },
    { skill: 'aws', related: ['kubernetes'], weight: 0.6 },
  ],
  
  // Design
  'figma': [
    { skill: 'ui design', related: ['figma'], weight: 0.9 },
    { skill: 'ux design', related: ['figma'], weight: 0.85 },
    { skill: 'sketch', related: ['figma'], weight: 0.7 },
  ],
}

// Different spellings of the same skill
const ALIASES: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  postgres: 'postgresql',
  k8s: 'kubernetes',
  golang: 'go',
  ux: 'ux design',
  ui: 'ui design',
  'amazon web services': 'aws',
  nodejs: 'node',
}

// Normaliseer skill naam
export function normalizeSkill(skill: string): string {
  const clean = skill.toLowerCase().trim().replace(/\s+/g, ' ')
  return ALIASES[clean] ?? clean.replace(/[. ]?js$/, '')
}

// The graph is written with readable names; look-ups need the normalised ones ("node.js" -> "node")
const GRAPH: Record<string, SkillRelation[]> = Object.fromEntries(Object.entries(SKILLS_GRAPH).map(([k, v]) => [normalizeSkill(k), v]))

/** Skills that are closely related to this one, strongest first. */
export const relatedSkills = (skill: string) =>
  [...(GRAPH[normalizeSkill(skill)] ?? [])].sort((a, b) => b.weight - a.weight).map(r => r.skill)

// Bereken skill match met inference
export function calculateSkillMatch(
  candidateSkills: string[],
  requiredSkills: string[],
  mustHaveSkills: string[] = []
): { score: number; breakdown: SkillMatchDetail[] } {
  const candidateNormalized = candidateSkills.map(normalizeSkill)
  const requiredNormalized = requiredSkills.map(normalizeSkill)
  const mustHaveNormalized = mustHaveSkills.map(normalizeSkill)
  
  const breakdown: SkillMatchDetail[] = []
  let totalScore = 0
  let maxScore = 0

  for (const required of requiredNormalized) {
    const isMustHave = mustHaveNormalized.includes(required)
    const weight = isMustHave ? 2 : 1 // Must-have telt dubbel
    maxScore += weight

    // Directe match
    if (candidateNormalized.includes(required)) {
      totalScore += weight
      breakdown.push({
        skill: required,
        match: 'direct',
        score: 1,
        isMustHave,
      })
      continue
    }

    // Inferred match via skills graph
    const inferred = findInferredMatch(required, candidateNormalized)
    if (inferred) {
      totalScore += weight * inferred.weight
      breakdown.push({
        skill: required,
        match: 'inferred',
        score: inferred.weight,
        inferredFrom: inferred.from,
        isMustHave,
      })
      continue
    }

    // Geen match
    breakdown.push({
      skill: required,
      match: 'missing',
      score: 0,
      isMustHave,
    })
  }

  // Must-have penalty
  const missingMustHave = breakdown.filter(b => b.isMustHave && b.score < 0.5)
  const penalty = missingMustHave.length > 0 ? 0.5 : 1

  return {
    score: maxScore > 0 ? (totalScore / maxScore) * penalty : 0,
    breakdown,
  }
}

interface SkillMatchDetail {
  skill: string
  match: 'direct' | 'inferred' | 'missing'
  score: number
  inferredFrom?: string
  isMustHave: boolean
}

function findInferredMatch(
  required: string,
  candidateSkills: string[]
): { from: string; weight: number } | null {
  const relations = GRAPH[required] || []
  
  for (const candidateSkill of candidateSkills) {
    // Check of candidate skill gerelateerd is aan required
    const relation = relations.find(r => 
      normalizeSkill(r.skill) === candidateSkill
    )
    if (relation && relation.weight >= 0.6) {
      return { from: candidateSkill, weight: relation.weight }
    }

    // Check omgekeerd: is required gerelateerd aan candidate skill
    const reverseRelations = GRAPH[candidateSkill] || []
    const reverseRelation = reverseRelations.find(r =>
      normalizeSkill(r.skill) === required
    )
    if (reverseRelation && reverseRelation.weight >= 0.6) {
      return { from: candidateSkill, weight: reverseRelation.weight }
    }
  }

  return null
}

export { SKILLS_GRAPH }
