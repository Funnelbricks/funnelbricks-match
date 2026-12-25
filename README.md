# Funnelbricks Match

Workstr, a Funnelbricks product: a video feed for jobs (Next.js + Supabase). Companies pay by number of active vacancies; candidates are free.

Live: https://funnelbricks.github.io/funnelbricks-match/ (demo mode until the repository variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set). Every push to `main` deploys.

## Run

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL + anon key
npm run dev
```

## Database

```bash
npx supabase link --project-ref <ref>
npx supabase db push
```

## Test flow

1. Register account A, choose "Een bedrijf", post a vacancy.
2. In a private window register account B, choose "Op zoek naar werk", fill in skills.
3. B taps Interesse on A's video; A accepts within 72 hours; then the chat opens.

For quick testing turn off "Confirm email" (Supabase > Authentication > Sign In / Providers > Email).
