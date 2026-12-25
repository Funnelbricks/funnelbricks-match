// supabase/functions/calculate-match-score/index.ts
// Berekent de match score tussen kandidaat en vacature

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

interface MatchRequest {
  candidate_id: string
  vacancy_id: string
}

serve(async (req) => {
  try {
    const { candidate_id, vacancy_id }: MatchRequest = await req.json()

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    // Haal kandidaat en vacature op
    const { data: candidate } = await supabase
      .from("candidates")
      .select("*")
      .eq("id", candidate_id)
      .single()

    const { data: vacancy } = await supabase
      .from("vacancies")
      .select("*")
      .eq("id", vacancy_id)
      .single()

    if (!candidate || !vacancy) {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404 })
    }

    // Bereken score
    const score = calculateScore(candidate, vacancy)

    // Update match met score
    await supabase
      .from("matches")
      .update({ 
        score: score.total,
        score_breakdown: score.breakdown 
      })
      .eq("candidate_id", candidate_id)
      .eq("vacancy_id", vacancy_id)

    return new Response(JSON.stringify(score), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})

function calculateScore(candidate: any, vacancy: any) {
  // Skills overlap
  const candidateSkills = new Set(candidate.skills?.map((s: string) => s.toLowerCase()) || [])
  const vacancySkills = vacancy.skills?.map((s: string) => s.toLowerCase()) || []
  const mustHave = vacancy.must_have_skills?.map((s: string) => s.toLowerCase()) || []

  // Must-have check
  const hasMustHave = mustHave.every((s: string) => candidateSkills.has(s))
  const skillOverlap = vacancySkills.filter((s: string) => candidateSkills.has(s)).length
  const skillScore = hasMustHave 
    ? (skillOverlap / Math.max(vacancySkills.length, 1)) 
    : 0.3

  // Remote match
  const remoteScore = candidate.remote_preference === vacancy.remote_type ? 1 : 
                      vacancy.remote_type === "remote" ? 0.9 : 0.6

  // Salary overlap
  const salaryOverlap = calculateSalaryOverlap(
    candidate.salary_min, candidate.salary_max,
    vacancy.salary_min, vacancy.salary_max
  )

  // Experience
  const levels = { junior: 1, medior: 2, senior: 3 }
  const expDiff = Math.abs(
    (levels[candidate.experience_level] || 2) - 
    (levels[vacancy.experience_level] || 2)
  )
  const expScore = expDiff === 0 ? 1 : expDiff === 1 ? 0.7 : 0.4

  // Weighted total
  const total = (
    skillScore * 0.40 +
    remoteScore * 0.20 +
    salaryOverlap * 0.20 +
    expScore * 0.20
  ) * 100

  return {
    total: Math.round(total * 10) / 10,
    breakdown: {
      skills: Math.round(skillScore * 100),
      remote: Math.round(remoteScore * 100),
      salary: Math.round(salaryOverlap * 100),
      experience: Math.round(expScore * 100),
    }
  }
}

function calculateSalaryOverlap(cMin: number, cMax: number, vMin: number, vMax: number): number {
  if (!cMin || !vMin) return 0.5
  const overlapStart = Math.max(cMin, vMin)
  const overlapEnd = Math.min(cMax || cMin + 1000, vMax || vMin + 1000)
  if (overlapEnd < overlapStart) return 0.2
  const overlap = overlapEnd - overlapStart
  const range = (cMax || cMin + 1000) - cMin
  return Math.min(overlap / range, 1)
}
