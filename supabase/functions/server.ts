// supabase/functions/server.ts
// Local development server for Edge Functions

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const PORT = parseInt(Deno.env.get("PORT") || "8000")

// Import function handlers
import { handleCalculateScore } from "./calculate-match-score/handler.ts"
import { handleSendNotification } from "./send-notification/handler.ts"
import { handleProcessSwipe } from "./process-swipe/handler.ts"

const routes: Record<string, (req: Request) => Promise<Response>> = {
  "/calculate-match-score": handleCalculateScore,
  "/send-notification": handleSendNotification,
  "/process-swipe": handleProcessSwipe,
  "/health": async () => new Response(JSON.stringify({ status: "ok" }), {
    headers: { "Content-Type": "application/json" },
  }),
}

console.log(`Edge Functions server starting on port ${PORT}`)

await serve(async (req) => {
  const url = new URL(req.url)
  const path = url.pathname

  // CORS headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  }

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders })
  }

  const handler = routes[path]
  if (!handler) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  try {
    const response = await handler(req)
    // Add CORS headers to response
    const newHeaders = new Headers(response.headers)
    Object.entries(corsHeaders).forEach(([key, value]) => {
      newHeaders.set(key, value)
    })
    return new Response(response.body, {
      status: response.status,
      headers: newHeaders,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }
}, { port: PORT })
