-- Candidate feed (save, undo) and company dashboard (pipeline, notes, vacancy stats)
ALTER TYPE match_status ADD VALUE IF NOT EXISTS 'shortlist';
ALTER TYPE match_status ADD VALUE IF NOT EXISTS 'interview';

CREATE TABLE saved_vacancies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    vacancy_id UUID NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (candidate_id, vacancy_id)
);
ALTER TABLE saved_vacancies ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_own ON saved_vacancies FOR ALL
    USING (candidate_id = my_candidate_id()) WITH CHECK (candidate_id = my_candidate_id());

-- Only a rejection can be undone; a right swipe already made a match
CREATE POLICY swipes_undo ON swipes FOR DELETE USING (candidate_id = my_candidate_id() AND direction = 'left');

-- Recruiter notes live outside matches, so candidates can never read them
CREATE TABLE match_notes (
    match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE CASCADE,
    note TEXT NOT NULL DEFAULT ''
);
ALTER TABLE match_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY notes_company ON match_notes FOR ALL
    USING (match_id IN (SELECT m.id FROM matches m JOIN vacancies v ON v.id = m.vacancy_id WHERE v.company_id IN (SELECT my_company_ids())))
    WITH CHECK (match_id IN (SELECT m.id FROM matches m JOIN vacancies v ON v.id = m.vacancy_id WHERE v.company_id IN (SELECT my_company_ids())));

-- Counts only: a company never learns who swiped left
CREATE FUNCTION vacancy_stats() RETURNS TABLE (vacancy_id uuid, seen bigint, liked bigint) AS $$
    SELECT s.vacancy_id, count(*), count(*) FILTER (WHERE s.direction = 'right')
    FROM swipes s JOIN vacancies v ON v.id = s.vacancy_id
    WHERE v.company_id IN (SELECT my_company_ids())
    GROUP BY s.vacancy_id
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
