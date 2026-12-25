// supabase/functions/send-notification/index.ts
// Verstuurt push notificaties

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

interface NotificationPayload {
  user_id: string
  title: string
  body: string
  data?: Record<string, any>
}

serve(async (req) => {
  try {
    const payload: NotificationPayload = await req.json()

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    // Haal push tokens op
    const { data: tokens } = await supabase
      .from("push_tokens")
      .select("token")
      .eq("user_id", payload.user_id)

    if (!tokens || tokens.length === 0) {
      return new Response(JSON.stringify({ message: "No tokens found" }), { status: 200 })
    }

    // Sla notificatie op in database
    await supabase.from("notifications").insert({
      user_id: payload.user_id,
      type: payload.data?.type || "general",
      title: payload.title,
      body: payload.body,
      data: payload.data || {},
    })

    // Verstuur push notificaties
    const messages = tokens.map((t) => ({
      to: t.token,
      title: payload.title,
      body: payload.body,
      data: payload.data,
      sound: "default",
    }))

    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    })

    const result = await response.json()

    return new Response(JSON.stringify({ success: true, result }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})
