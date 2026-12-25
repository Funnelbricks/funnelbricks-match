-- Fixes that make the schema usable from the browser (RLS), plus ideal_candidates.

-- 1. public.users row for every auth signup
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email) VALUES (NEW.id, COALESCE(NEW.email, NEW.id::text))
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 2. Swipe triggers: swipes has no user_id, so update_last_active broke every swipe
CREATE OR REPLACE FUNCTION update_last_active() RETURNS TRIGGER AS $$
BEGIN
    UPDATE users SET last_active = NOW()
    WHERE id = (SELECT user_id FROM candidates WHERE id = NEW.candidate_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
ALTER FUNCTION check_mutual_swipe() SECURITY DEFINER SET search_path = public;
ALTER FUNCTION log_swipe_feedback() SECURITY DEFINER SET search_path = public;
ALTER FUNCTION notify_new_match() SET search_path = public;
ALTER FUNCTION notify_new_message() SET search_path = public;
DROP TRIGGER trigger_new_message ON messages;
DROP FUNCTION on_new_message();

-- 3. Helpers: policies that query each other's tables recurse forever
CREATE FUNCTION my_candidate_id() RETURNS uuid AS $$
    SELECT id FROM candidates WHERE user_id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
CREATE FUNCTION my_company_ids() RETURNS SETOF uuid AS $$
    SELECT company_id FROM company_members WHERE user_id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
CREATE FUNCTION my_match_ids() RETURNS SETOF uuid AS $$
    SELECT m.id FROM matches m JOIN vacancies v ON v.id = m.vacancy_id
    WHERE m.candidate_id = my_candidate_id() OR v.company_id IN (SELECT my_company_ids())
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
CREATE FUNCTION my_matched_candidate_ids() RETURNS SETOF uuid AS $$
    SELECT m.candidate_id FROM matches m JOIN vacancies v ON v.id = m.vacancy_id
    WHERE v.company_id IN (SELECT my_company_ids())
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
CREATE FUNCTION my_matched_vacancy_ids() RETURNS SETOF uuid AS $$
    SELECT vacancy_id FROM matches WHERE candidate_id = my_candidate_id()
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
CREATE FUNCTION created_company(cid uuid) RETURNS boolean AS $$
    SELECT EXISTS (SELECT 1 FROM companies WHERE id = cid AND created_by = auth.uid())
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 4. Rebuild policies without recursion and without the open match insert
DO $$
DECLARE p record;
BEGIN
    FOR p IN SELECT policyname, tablename FROM pg_policies
             WHERE schemaname = 'public'
               AND tablename IN ('users','candidates','companies','company_members','vacancies','swipes','matches','messages')
    LOOP
        EXECUTE format('DROP POLICY %I ON %I', p.policyname, p.tablename);
    END LOOP;
END $$;

CREATE POLICY users_select ON users FOR SELECT USING (id = auth.uid());
CREATE POLICY users_update ON users FOR UPDATE USING (id = auth.uid())
    WITH CHECK (id = auth.uid() AND role IN ('candidate', 'company_admin'));

CREATE POLICY candidates_own ON candidates FOR ALL
    USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY candidates_matched ON candidates FOR SELECT
    USING (id IN (SELECT my_matched_candidate_ids()));

CREATE POLICY companies_select ON companies FOR SELECT TO authenticated USING (true);
CREATE POLICY companies_insert ON companies FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY companies_update ON companies FOR UPDATE
    USING (id IN (SELECT my_company_ids())) WITH CHECK (id IN (SELECT my_company_ids()));

CREATE POLICY members_select ON company_members FOR SELECT USING (company_id IN (SELECT my_company_ids()));
CREATE POLICY members_creator ON company_members FOR INSERT
    WITH CHECK (user_id = auth.uid() AND role = 'company_admin' AND created_company(company_id));

CREATE POLICY vacancies_active ON vacancies FOR SELECT TO authenticated
    USING (status = 'active' OR id IN (SELECT my_matched_vacancy_ids()));
CREATE POLICY vacancies_company ON vacancies FOR ALL
    USING (company_id IN (SELECT my_company_ids())) WITH CHECK (company_id IN (SELECT my_company_ids()));

CREATE POLICY swipes_select ON swipes FOR SELECT USING (candidate_id = my_candidate_id());
CREATE POLICY swipes_insert ON swipes FOR INSERT WITH CHECK (candidate_id = my_candidate_id());

CREATE POLICY matches_select ON matches FOR SELECT USING (id IN (SELECT my_match_ids()));
CREATE POLICY matches_company_update ON matches FOR UPDATE
    USING (vacancy_id IN (SELECT id FROM vacancies WHERE company_id IN (SELECT my_company_ids())));
REVOKE UPDATE ON matches FROM authenticated, anon;
GRANT UPDATE (status) ON matches TO authenticated;

CREATE POLICY messages_select ON messages FOR SELECT USING (match_id IN (SELECT my_match_ids()));
CREATE POLICY messages_insert ON messages FOR INSERT
    WITH CHECK (sender_id = auth.uid() AND match_id IN (SELECT my_match_ids()));

-- 5. The view ran as owner (leaked every chat); the read function had no participant check
ALTER VIEW chat_overview SET (security_invoker = true);
CREATE OR REPLACE FUNCTION mark_messages_as_read(p_match_id UUID) RETURNS void AS $$
    UPDATE messages SET read = TRUE
    WHERE match_id = p_match_id AND sender_id != auth.uid() AND read = FALSE
      AND p_match_id IN (SELECT my_match_ids())
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- 6. Ideal candidates (was client-side only)
CREATE TABLE ideal_candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    skills TEXT[] NOT NULL DEFAULT '{}',
    experience_level experience_level NOT NULL DEFAULT 'medior',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE ideal_candidates ENABLE ROW LEVEL SECURITY;
CREATE POLICY ideal_company ON ideal_candidates FOR ALL
    USING (company_id IN (SELECT my_company_ids())) WITH CHECK (company_id IN (SELECT my_company_ids()));
