// supabase/functions/process-swipe/index.ts
// Verwerkt een swipe en maakt match aan indien nodig

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

interface SwipePayload {
  candidate_id: string
  vacancy_id: string
  direction: "left" | "right"
}

serve(async (req) => {
  try {
    const { candidate_id, vacancy_id, direction }: SwipePayload = await req.json()

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    // Sla swipe op
    const { error: swipeError } = await supabase
      .from("swipes")
      .insert({ candidate_id, vacancy_id, direction })

    if (swipeError) {
      return new Response(JSON.stringify({ error: swipeError.message }), { status: 400 })
    }

    // Bij right swipe: check voor match
    if (direction === "right") {
      // Check of er al een match is
      const { data: existingMatch } = await supabase
        .from("matches")
        .select("id")
        .eq("candidate_id", candidate_id)
        .eq("vacancy_id", vacancy_id)
        .single()

      if (!existingMatch) {
        // Maak match aan
        const { data: match } = await supabase
          .from("matches")
          .insert({
            candidate_id,
            vacancy_id,
            status: "matched",
          })
          .select()
          .single()

        // Bereken score (roep andere function aan)
        if (match) {
          await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/calculate-match-score`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
            },
            body: JSON.stringify({ candidate_id, vacancy_id }),
          })
        }

        return new Response(JSON.stringify({ 
          success: true, 
          matched: true,
          match_id: match?.id 
        }), {
          headers: { "Content-Type": "application/json" },
        })
      }
    }

    return new Response(JSON.stringify({ success: true, matched: false }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})
