# Edge Functions - Docker

## Lokaal draaien

```bash
# Build en start
docker-compose up --build

# Of in achtergrond
docker-compose up -d --build

# Logs bekijken
docker-compose logs -f functions

# Stoppen
docker-compose down
```

## Testen

```bash
# Health check
curl http://localhost:8000/health

# Match score berekenen
curl -X POST http://localhost:8000/calculate-match-score \
  -H "Content-Type: application/json" \
  -d '{"candidate_id": "...", "vacancy_id": "..."}'

# Swipe verwerken
curl -X POST http://localhost:8000/process-swipe \
  -H "Content-Type: application/json" \
  -d '{"candidate_id": "...", "vacancy_id": "...", "direction": "right"}'
```

## Environment variables

Zorg dat `.env.local` deze variabelen bevat:

```env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_ANON_KEY=eyJ...
```

## Productie deployment

Voor productie kun je de functions deployen naar:
- **Supabase** (aanbevolen): `supabase functions deploy`
- **Railway / Render**: Push de Docker container
- **AWS Lambda**: Via een adapter
- **Google Cloud Run**: Direct vanuit Docker

### Cloud Run voorbeeld

```bash
# Build
docker build -f Dockerfile.functions -t gcr.io/PROJECT/jobmatch-functions .

# Push
docker push gcr.io/PROJECT/jobmatch-functions

# Deploy
gcloud run deploy jobmatch-functions \
  --image gcr.io/PROJECT/jobmatch-functions \
  --platform managed \
  --region europe-west1 \
  --allow-unauthenticated
```
