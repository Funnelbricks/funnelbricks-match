// Runs all migrations in an in-memory Postgres and walks the app flow under RLS.
// npm test
import { PGlite } from '@electric-sql/pglite'
import { vector } from '@electric-sql/pglite-pgvector'
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const db = new PGlite({ extensions: { vector, uuid_ossp } })

// The bits Supabase provides
await db.exec(`
  CREATE SCHEMA auth;
  CREATE TABLE auth.users (id uuid PRIMARY KEY, email text);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.uid', true), '')::uuid $$;
  CREATE ROLE anon; CREATE ROLE authenticated;
  CREATE PUBLICATION supabase_realtime;
  CREATE SCHEMA storage;
  CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
  CREATE TABLE storage.objects (bucket_id text, name text);
  ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  CREATE FUNCTION storage.foldername(n text) RETURNS text[] LANGUAGE sql AS $$ SELECT (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
  GRANT USAGE ON SCHEMA storage TO authenticated;
  GRANT ALL ON storage.objects TO authenticated;
  GRANT USAGE ON SCHEMA public, auth TO anon, authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
`)
const dir = new URL('../migrations/', import.meta.url)
for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))

const [boss, anna, eve] = [1, 2, 3].map(n => `00000000-0000-0000-0000-00000000000${n}`)
for (const id of [boss, anna, eve]) await db.query('INSERT INTO auth.users VALUES ($1, $2)', [id, `${id}@x.nl`])

async function as(uid, sql, params = []) {
  await db.exec(`SET app.uid = '${uid}'; SET ROLE authenticated`)
  try {
    return (await db.query(sql, params)).rows
  } finally {
    await db.exec('RESET ROLE')
  }
}

const [co] = await as(boss, `INSERT INTO companies (name, created_by) VALUES ('Acme', $1) RETURNING id`, [boss])
await as(boss, `INSERT INTO company_members (company_id, user_id, role) VALUES ($1, $2, 'company_admin')`, [co.id, boss])
await assert.rejects(as(boss, `INSERT INTO vacancies (company_id, title, salary_min) VALUES ($1, 'x', 3000)`, [co.id]), /KvK/)
await as(boss, `UPDATE companies SET kvk = '12345678' WHERE id = $1`, [co.id])
await assert.rejects(as(boss, `UPDATE companies SET plan = 'onbeperkt' WHERE id = $1`, [co.id]), /betalen/)
await as(boss, `UPDATE users SET role = 'company_admin', onboarding_completed = true WHERE id = $1`, [boss])
const [vac] = await as(boss, `INSERT INTO vacancies (company_id, title, skills, salary_min, created_by) VALUES ($1, 'Dev', '{React}', 3000, $2) RETURNING id`, [co.id, boss])
await assert.rejects(as(boss, `INSERT INTO vacancies (company_id, title, salary_min) VALUES ($1, 'Twee', 3000)`, [co.id]), /1 actieve/)
await assert.rejects(as(boss, `INSERT INTO vacancies (company_id, title) VALUES ($1, 'Geen salaris')`, [co.id]), /active_needs_salary|1 actieve/)
await db.query(`UPDATE companies SET plan = 'groei' WHERE id = $1`, [co.id])
await as(boss, `INSERT INTO ideal_candidates (company_id, name) VALUES ($1, 'Ideaal')`, [co.id])

const [cand] = await as(anna, `INSERT INTO candidates (user_id, name) VALUES ($1, 'Anna') RETURNING id`, [anna])
assert.equal((await as(anna, `SELECT * FROM vacancies`)).length, 1)
assert.equal((await as(boss, `SELECT * FROM candidates`)).length, 0, 'company sees nobody before a match')
await as(anna, `INSERT INTO swipes (candidate_id, vacancy_id, direction) VALUES ($1, $2, 'right')`, [cand.id, vac.id])

const [match] = await as(anna, `SELECT id, status, respond_by FROM matches`)
assert.equal(match.status, 'pending', 'interest is not a match yet')
assert.ok(match.respond_by, 'with a deadline')
assert.equal((await as(boss, `SELECT * FROM candidates`)).length, 0, 'anonymous until the company says yes')
assert.equal((await as(boss, `SELECT * FROM pending_applicants()`)).length, 1)
assert.equal((await as(eve, `SELECT * FROM pending_applicants()`)).length, 0)
await assert.rejects(as(anna, `INSERT INTO messages (match_id, sender_id, content) VALUES ($1, $2, 'te vroeg')`, [match.id, anna]))
await assert.rejects(as(boss, `UPDATE matches SET status = 'hired' WHERE id = $1`, [match.id]), /ja of nee/)
await as(boss, `UPDATE matches SET status = 'matched' WHERE id = $1`, [match.id])
assert.equal((await as(boss, `SELECT * FROM candidates`)).length, 1, 'name visible after yes')
assert.equal((await as(boss, `SELECT * FROM pending_applicants()`)).length, 0)
const [promise] = await as(anna, `SELECT * FROM response_stats()`)
assert.deepEqual([Number(promise.on_time), Number(promise.total)], [1, 1])
await as(anna, `INSERT INTO messages (match_id, sender_id, content) VALUES ($1, $2, 'hoi')`, [match.id, anna])
assert.equal((await as(boss, `SELECT * FROM messages`)).length, 1)
assert.equal((await as(boss, `SELECT * FROM notifications`)).length, 2)
await as(boss, `SELECT mark_messages_as_read($1)`, [match.id])
assert.equal((await as(anna, `SELECT read FROM messages`))[0].read, true)
await as(boss, `UPDATE matches SET status = 'hired' WHERE id = $1`, [match.id])
assert.equal((await as(anna, `SELECT status FROM matches`))[0].status, 'hired')

// Feed + dashboard
await as(boss, `UPDATE matches SET status = 'interview' WHERE id = $1`, [match.id])
await as(boss, `INSERT INTO match_notes (match_id, note) VALUES ($1, 'sterk')`, [match.id])
assert.equal((await as(anna, `SELECT * FROM match_notes`)).length, 0, 'candidate cannot read notes')
assert.equal(Number((await as(boss, `SELECT * FROM vacancy_stats()`))[0].liked), 1)
assert.equal((await as(eve, `SELECT * FROM vacancy_stats()`)).length, 0)
await as(anna, `INSERT INTO saved_vacancies (candidate_id, vacancy_id) VALUES ($1, $2)`, [cand.id, vac.id])
await assert.rejects(as(eve, `INSERT INTO saved_vacancies (candidate_id, vacancy_id) VALUES ($1, $2)`, [cand.id, vac.id]))
await as(anna, `DELETE FROM swipes`)
assert.equal((await as(anna, `SELECT * FROM swipes`)).length, 1, 'a right swipe cannot be undone')
const [other] = await as(boss, `INSERT INTO vacancies (company_id, title, salary_min) VALUES ($1, 'Ops', 3000) RETURNING id`, [co.id])
await as(anna, `INSERT INTO swipes (candidate_id, vacancy_id, direction) VALUES ($1, $2, 'left')`, [cand.id, other.id])
await as(anna, `DELETE FROM swipes WHERE vacancy_id = $1`, [other.id])
assert.equal((await as(anna, `SELECT * FROM swipes`)).length, 1, 'a left swipe can be undone')

// Stage moments + ratios
const day = n => new Date(Date.now() - n * 864e5).toISOString()
const stamps = async () => (await as(boss, `SELECT shortlisted_at, interviewed_at, offered_at, hired_at FROM matches`))[0]
await as(boss, `UPDATE matches SET status = 'offer' WHERE id = $1`, [match.id])
let t = await stamps()
assert.ok(t.shortlisted_at && t.interviewed_at && t.offered_at && !t.hired_at, 'skipped stages count as reached')
await as(boss, `UPDATE matches SET status = 'rejected' WHERE id = $1`, [match.id])
assert.ok((await stamps()).offered_at, 'a declined offer stays an offer')
await as(boss, `UPDATE matches SET status = 'shortlist' WHERE id = $1`, [match.id])
assert.equal((await stamps()).offered_at, null, 'moving back corrects the history')

const { ratios, stageStamps } = await import('../../src/lib/ratios.ts')
assert.deepEqual(stageStamps({ shortlisted_at: 'a' }, 'interview', 'b'), { shortlisted_at: 'a', interviewed_at: 'b', offered_at: null, hired_at: null })
assert.deepEqual(stageStamps({ offered_at: 'a' }, 'rejected'), {})
const m = over => ({ vacancyId: 'v', status: 'matched', ...over })
const all = { shortlisted_at: day(5), interviewed_at: day(4), offered_at: day(3) }
const r = ratios({ liked: 10, vacancies: [{ id: 'v', created_at: day(20) }], matches: [m({ ...all, hired_at: day(0), status: 'hired' }), m({ ...all, status: 'offer' }), m(), m(), m(), m(), m(), m()] })
assert.equal(r.matchRate, 80)
assert.equal(r.shortlistRate, 25)
assert.equal(r.interviewRate, 100)
assert.equal(r.offerAcceptance, 50)
assert.equal(r.timeToFill, 20)
assert.deepEqual(r.biggest, { from: 'Match', to: 'Shortlist', lost: 75 })
assert.equal(ratios({ liked: 0, vacancies: [], matches: [] }).shortlistRate, null)

// CV files
await as(anna, `INSERT INTO storage.objects VALUES ('cvs', $1)`, [`${anna}/cv.pdf`])
await assert.rejects(as(eve, `INSERT INTO storage.objects VALUES ('cvs', $1)`, [`${anna}/x.pdf`]))
assert.equal((await as(boss, `SELECT * FROM storage.objects`)).length, 1, 'matched company reads the CV')
assert.equal((await as(eve, `SELECT * FROM storage.objects`)).length, 0)

const { followUp, slots, TONES } = await import('../../src/lib/followup.ts')
for (const tone of TONES) for (const v of [0, 1]) assert.match(followUp({ me: 'Lisa de Vries', company: 'TechCorp', title: 'Dev', skills: [] }, tone, v).body, /Lisa/)
assert.equal(slots(new Date('2026-12-25T12:00:00'))[0].startsWith('maandag 28'), true, 'skips the weekend')

// Matching spellings + vacancy optimiser
const { calculateSkillMatch, normalizeSkill, relatedSkills } = await import('../../src/lib/matching/skills-graph.ts')
assert.equal(normalizeSkill('React.js'), normalizeSkill('reactjs'))
assert.equal(normalizeSkill('Postgres'), 'postgresql')
assert.equal(normalizeSkill('JS'), 'javascript')
assert.equal(calculateSkillMatch(['JavaScript'], ['Node.js']).breakdown[0].match, 'inferred', 'node.js relations are found')
const { analyse, applyAll, cleanRewrite } = await import('../../src/lib/optimize.ts')
const ctx = { candidates: [{ skills: ['React', 'CSS'], salary_min: 5200 }], related: relatedSkills, norm: normalizeSkill }
const weak = { title: 'Frontend Developer', description: 'Werken met React en Figma.', skills: ['React'], must_have_skills: [], location: 'Breda', remote_type: 'hybrid', salary_min: 4000, salary_max: 5000 }
const before = analyse(weak, ctx)
assert.ok(before.suggestions.some(s => s.id === 'skill:Figma'), 'reads skills from the text')
assert.ok(before.suggestions.some(s => s.id === 'salary' && s.apply(weak).salary_max === 6000))
const { next } = applyAll(weak, before.suggestions)
assert.ok(analyse(next, ctx).score > before.score && analyse(next, ctx).score >= 90)
assert.match(next.description, /Figma/)
assert.equal(cleanRewrite('<b>kort</b>'), null)
assert.equal(cleanRewrite(42), null)

const { dayLabel, listTime } = await import('../../src/lib/chat.ts')
const noon = new Date('2026-12-25T12:00:00')
assert.equal(dayLabel('2026-12-25T01:00:00', noon), 'Vandaag')
assert.equal(dayLabel('2026-12-24T23:00:00', noon), 'Gisteren')
assert.equal(dayLabel('2026-12-21T10:00:00', noon), 'maandag')
assert.match(listTime('2026-12-25T09:05:00', noon), /09:05/)

const { parsePrefs, DEFAULTS } = await import('../../src/lib/prefs.ts')
assert.deepEqual(parsePrefs('not json'), DEFAULTS)
assert.equal(parsePrefs('{"theme":"dark","enterSends":"no"}').theme, 'dark')
assert.equal(parsePrefs('{"enterSends":"no"}').enterSends, true)
assert.deepEqual(parsePrefs('{"callTimes":[]}').callTimes, DEFAULTS.callTimes)

const { isVideo, mediaProblem } = await import('../../src/lib/media.ts')
assert.ok(isVideo('https://x/a.MP4?t=1') && !isVideo('/photos/p1.jpg'))
assert.equal(mediaProblem({ name: 'a.jpg', size: 1000 }), '')
assert.match(mediaProblem({ name: 'a.exe', size: 1 }), /kies een foto/)
assert.match(mediaProblem({ name: 'a.mp4', size: 40 * 1024 * 1024 }), /te groot/)

await as(boss, `INSERT INTO storage.objects VALUES ('media', $1)`, [`${co.id}/a.mp4`])
await assert.rejects(as(eve, `INSERT INTO storage.objects VALUES ('media', $1)`, [`${co.id}/b.mp4`]), 'only members add company media')

const { distanceKm, limits } = await import('../../src/lib/fit.ts')
assert.ok(distanceKm('Groningen', 'Maastricht') > 250 && distanceKm('Amsterdam', 'Utrecht') < 45)
assert.equal(distanceKm('Ergens', 'Utrecht'), null)
const fits = { skills: 1, asksSkills: true, missingMustHave: [], distance: 10, maxTravel: 50, remoteType: 'onsite', remotePreference: 'hybrid', wanted: 3000, offered: 4000 }
assert.deepEqual(limits(fits), { cap: 100, blockers: [] })
assert.equal(limits({ ...fits, skills: 0 }).cap, 30, 'no asked skill can never look like a good match')
assert.equal(limits({ ...fits, distance: 250 }).cap, 45)
assert.equal(limits({ ...fits, distance: 250, remoteType: 'remote' }).cap, 100)
assert.equal(limits({ ...fits, wanted: 9000 }).cap, 60)

const { timeLeft, responseLabel } = await import('../../src/lib/deadline.ts')
const at = Date.parse('2026-12-25T12:00:00Z')
assert.equal(timeLeft('2026-12-26T12:00:00Z', at), 'nog 24 uur')
assert.equal(timeLeft('2026-12-25T11:00:00Z', at), 'te laat')
assert.equal(responseLabel({ on_time: 3, total: 4 }), '75% op tijd beantwoord')
assert.equal(responseLabel({ on_time: 0, total: 1 }), 'Antwoordt binnen 72 uur')

// Reports, follows and account deletion
await as(anna, `INSERT INTO reports (vacancy_id, reason) VALUES ($1, 'nepvacature')`, [vac.id])
assert.equal((await as(boss, `SELECT * FROM reports`)).length, 0)
await as(anna, `INSERT INTO follows VALUES ($1, $2)`, [cand.id, co.id])
await as(anna, `SELECT delete_my_account()`)
assert.equal((await db.query(`SELECT * FROM candidates`)).rows.length, 0)
assert.equal((await db.query(`SELECT * FROM matches`)).rows.length, 0)
await as(boss, `SELECT delete_my_account()`)
assert.equal((await db.query(`SELECT * FROM companies`)).rows.length, 0)

// An outsider gets nothing
for (const t of ['matches', 'messages', 'candidates', 'company_members', 'swipes', 'ideal_candidates', 'saved_vacancies', 'match_notes', 'chat_overview'])
  assert.equal((await as(eve, `SELECT * FROM ${t}`)).length, 0, `eve reads ${t}`)
await assert.rejects(as(eve, `INSERT INTO company_members (company_id, user_id, role) VALUES ($1, $2, 'company_admin')`, [co.id, eve]))
await assert.rejects(as(eve, `INSERT INTO matches (candidate_id, vacancy_id) VALUES ($1, $2)`, [cand.id, vac.id]))
await assert.rejects(as(eve, `INSERT INTO messages (match_id, sender_id, content) VALUES ($1, $2, 'spam')`, [match.id, eve]))
await assert.rejects(as(eve, `UPDATE users SET role = 'admin' WHERE id = $1`, [eve]))

console.log('RLS flow OK')
