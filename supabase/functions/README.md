# Supabase Edge Functions

## Functions

| Function | Beschrijving |
|----------|--------------|
| `calculate-match-score` | Berekent match score tussen kandidaat en vacature |
| `send-notification` | Verstuurt push notificatie |
| `process-swipe` | Verwerkt swipe en maakt match aan |

## Deployen

```bash
# Login
supabase login

# Link project
supabase link --project-ref jouw-project-id

# Deploy alle functions
supabase functions deploy

# Of individueel
supabase functions deploy calculate-match-score
supabase functions deploy send-notification
supabase functions deploy process-swipe
```

## Lokaal testen

```bash
# Start lokale functions
supabase functions serve

# Test een function
curl -X POST http://localhost:54321/functions/v1/calculate-match-score \
  -H "Content-Type: application/json" \
  -d '{"candidate_id": "...", "vacancy_id": "..."}'
```

## Aanroepen vanuit de app

```typescript
const { data, error } = await supabase.functions.invoke('calculate-match-score', {
  body: { candidate_id: '...', vacancy_id: '...' }
})
```

## Environment variables

De functions hebben automatisch toegang tot:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
