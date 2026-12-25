-- Mutual matching with a 72 hour answer promise, anonymity until both say yes, plans, trust.

ALTER TABLE vacancies
    ADD COLUMN hook TEXT CHECK (char_length(hook) <= 90),
    ADD COLUMN questions TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(questions) <= 3),
    ADD CONSTRAINT active_needs_salary CHECK (status <> 'active' OR salary_min IS NOT NULL);
ALTER TABLE candidates ADD COLUMN max_travel_km INTEGER NOT NULL DEFAULT 50 CHECK (max_travel_km BETWEEN 5 AND 300);
ALTER TABLE swipes ADD COLUMN answers TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE matches
    ADD COLUMN respond_by TIMESTAMPTZ,
    ADD COLUMN responded_at TIMESTAMPTZ,
    ADD COLUMN accepted_at TIMESTAMPTZ,
    ADD COLUMN answers TEXT[] NOT NULL DEFAULT '{}';

-- Interest is not a match yet: the company has 72 hours to answer
CREATE OR REPLACE FUNCTION check_mutual_swipe() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.direction = 'right' THEN
        INSERT INTO matches (candidate_id, vacancy_id, status, matched_at, respond_by, answers)
        VALUES (NEW.candidate_id, NEW.vacancy_id, 'pending', NOW(), NOW() + INTERVAL '72 hours', NEW.answers)
        ON CONFLICT (candidate_id, vacancy_id) DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE FUNCTION answer_interest() RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = 'pending' AND NEW.status <> 'pending' THEN
        IF NEW.status::text NOT IN ('matched', 'rejected') THEN RAISE EXCEPTION 'Zeg eerst ja of nee'; END IF;
        NEW.responded_at := NOW();
        IF NEW.status = 'matched' THEN
            NEW.accepted_at := NOW();
            NEW.matched_at := NOW();
        END IF;
    ELSIF NEW.status = 'pending' AND OLD.status <> 'pending' THEN
        RAISE EXCEPTION 'Een antwoord kan niet worden teruggedraaid';
    ELSIF OLD.status = 'rejected' AND OLD.accepted_at IS NULL AND NEW.status <> 'rejected' THEN
        RAISE EXCEPTION 'Deze kandidaat is al afgewezen';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;
CREATE TRIGGER trigger_answer_interest BEFORE UPDATE OF status ON matches
    FOR EACH ROW EXECUTE FUNCTION answer_interest();

-- A company sees who someone is (profile, CV, chat) only after saying yes
CREATE OR REPLACE FUNCTION my_matched_candidate_ids() RETURNS SETOF uuid AS $$
    SELECT m.candidate_id FROM matches m JOIN vacancies v ON v.id = m.vacancy_id
    WHERE v.company_id IN (SELECT my_company_ids()) AND m.accepted_at IS NOT NULL
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE FUNCTION pending_applicants() RETURNS TABLE (match_id uuid, skills text[], experience_level text, remote_preference text, salary_min int, salary_max int, location text, max_travel_km int) AS $$
    SELECT m.id, c.skills, c.experience_level::text, c.remote_preference::text, c.salary_min, c.salary_max, c.location, c.max_travel_km
    FROM matches m JOIN vacancies v ON v.id = m.vacancy_id JOIN candidates c ON c.id = m.candidate_id
    WHERE v.company_id IN (SELECT my_company_ids()) AND m.accepted_at IS NULL
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

DROP POLICY messages_insert ON messages;
CREATE POLICY messages_insert ON messages FOR INSERT
    WITH CHECK (sender_id = auth.uid() AND match_id IN (SELECT my_match_ids())
        AND match_id IN (SELECT id FROM matches WHERE accepted_at IS NOT NULL));

-- How well each company keeps the promise. Open interest within its deadline does not count yet.
CREATE FUNCTION response_stats() RETURNS TABLE (company_id uuid, on_time bigint, total bigint) AS $$
    SELECT v.company_id,
           COUNT(*) FILTER (WHERE m.responded_at <= m.respond_by),
           COUNT(*) FILTER (WHERE m.responded_at IS NOT NULL OR m.respond_by < NOW())
    FROM matches m JOIN vacancies v ON v.id = m.vacancy_id
    WHERE m.respond_by IS NOT NULL
    GROUP BY v.company_id
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Plans: the number of active vacancies. Same numbers as src/lib/plans.ts
UPDATE companies SET plan = 'gratis' WHERE plan IS NULL OR plan NOT IN ('gratis', 'start', 'groei', 'onbeperkt');
ALTER TABLE companies
    ALTER COLUMN plan SET DEFAULT 'gratis',
    ALTER COLUMN plan SET NOT NULL,
    ADD CONSTRAINT companies_plan CHECK (plan IN ('gratis', 'start', 'groei', 'onbeperkt'));

-- Only the server (later: the payment webhook) may change a plan
CREATE FUNCTION protect_plan() RETURNS TRIGGER AS $$
BEGIN
    IF current_user IN ('authenticated', 'anon') AND NEW.plan IS DISTINCT FROM (CASE WHEN TG_OP = 'INSERT' THEN 'gratis' ELSE OLD.plan END) THEN
        RAISE EXCEPTION 'Een abonnement wijzig je via betalen';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;
CREATE TRIGGER trigger_protect_plan BEFORE INSERT OR UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION protect_plan();

CREATE FUNCTION check_publish() RETURNS TRIGGER AS $$
DECLARE
    co companies%ROWTYPE;
    allowed int;
BEGIN
    IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status <> 'active') THEN
        -- the row lock stops two publishes slipping past the limit together
        SELECT * INTO co FROM companies WHERE id = NEW.company_id FOR UPDATE;
        IF co.kvk IS NULL THEN RAISE EXCEPTION 'Vul eerst je KvK-nummer in bij Instellingen'; END IF;
        allowed := CASE co.plan WHEN 'gratis' THEN 1 WHEN 'start' THEN 3 WHEN 'groei' THEN 10 ELSE 100000 END;
        IF (SELECT COUNT(*) FROM vacancies WHERE company_id = NEW.company_id AND status = 'active' AND id <> NEW.id) >= allowed THEN
            RAISE EXCEPTION 'Je abonnement staat % actieve vacature(s) toe', allowed;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
CREATE TRIGGER trigger_check_publish BEFORE INSERT OR UPDATE OF status ON vacancies
    FOR EACH ROW EXECUTE FUNCTION check_publish();

-- Follow a company
CREATE TABLE follows (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (candidate_id, company_id)
);
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY follows_own ON follows FOR ALL
    USING (candidate_id = my_candidate_id()) WITH CHECK (candidate_id = my_candidate_id());

-- Report a vacancy; only the server reads these
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vacancy_id UUID NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 500),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY reports_insert ON reports FOR INSERT WITH CHECK (user_id = auth.uid());

-- Deleting an account must not be blocked by old references
ALTER TABLE companies DROP CONSTRAINT companies_created_by_fkey,
    ADD CONSTRAINT companies_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE vacancies DROP CONSTRAINT vacancies_created_by_fkey,
    ADD CONSTRAINT vacancies_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE messages DROP CONSTRAINT messages_sender_id_fkey,
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE feedback_events DROP CONSTRAINT feedback_events_user_id_fkey,
    ADD CONSTRAINT feedback_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    DROP CONSTRAINT feedback_events_match_id_fkey,
    ADD CONSTRAINT feedback_events_match_id_fkey FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;

CREATE FUNCTION delete_my_account() RETURNS void AS $$
    -- A company without other members goes with its last user
    DELETE FROM companies WHERE id IN (SELECT my_company_ids())
        AND (SELECT COUNT(*) FROM company_members m WHERE m.company_id = companies.id) = 1;
    DELETE FROM users WHERE id = auth.uid();
    DELETE FROM auth.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;
REVOKE EXECUTE ON FUNCTION delete_my_account() FROM anon;
