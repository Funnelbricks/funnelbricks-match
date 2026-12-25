-- =============================================
-- Row Level Security Policies
-- Job Matching App - Supabase
-- =============================================

-- =============================================
-- USERS
-- =============================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own record" ON users
    FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can update own record" ON users
    FOR UPDATE USING (id = auth.uid());

-- =============================================
-- CANDIDATES
-- =============================================
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Kandidaat ziet en bewerkt alleen zichzelf
CREATE POLICY "Candidates manage own profile" ON candidates
    FOR ALL USING (user_id = auth.uid());

-- Recruiters/Q4S kunnen kandidaten zien die gematcht zijn met hun vacatures
CREATE POLICY "Recruiters can view matched candidates" ON candidates
    FOR SELECT USING (
        id IN (
            SELECT m.candidate_id 
            FROM matches m
            JOIN vacancies v ON v.id = m.vacancy_id
            JOIN company_members cm ON cm.company_id = v.company_id
            WHERE cm.user_id = auth.uid()
        )
    );

-- =============================================
-- COMPANIES
-- =============================================
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view their companies" ON companies
    FOR SELECT USING (
        id IN (SELECT company_id FROM company_members WHERE user_id = auth.uid())
    );

CREATE POLICY "Company admins can update company" ON companies
    FOR UPDATE USING (
        id IN (
            SELECT company_id FROM company_members 
            WHERE user_id = auth.uid() AND role IN ('company_admin', 'q4s_recruiter')
        )
    );

CREATE POLICY "Authenticated users can create company" ON companies
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- =============================================
-- COMPANY MEMBERS
-- =============================================
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view co-members" ON company_members
    FOR SELECT USING (
        company_id IN (SELECT company_id FROM company_members WHERE user_id = auth.uid())
    );

CREATE POLICY "Admins can manage members" ON company_members
    FOR ALL USING (
        company_id IN (
            SELECT company_id FROM company_members 
            WHERE user_id = auth.uid() AND role IN ('company_admin', 'q4s_recruiter')
        )
    );

-- =============================================
-- VACANCIES
-- =============================================
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;

-- Iedereen kan actieve vacatures zien (voor de feed)
CREATE POLICY "Anyone can view active vacancies" ON vacancies
    FOR SELECT USING (status = 'active');

-- Bedrijfsleden kunnen hun vacatures beheren
CREATE POLICY "Company members manage own vacancies" ON vacancies
    FOR ALL USING (
        company_id IN (SELECT company_id FROM company_members WHERE user_id = auth.uid())
    );

-- =============================================
-- SWIPES
-- =============================================
ALTER TABLE swipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates manage own swipes" ON swipes
    FOR ALL USING (
        candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid())
    );

-- =============================================
-- MATCHES
-- =============================================
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

-- Kandidaat ziet eigen matches
CREATE POLICY "Candidates view own matches" ON matches
    FOR SELECT USING (
        candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid())
    );

-- Bedrijf ziet matches op hun vacatures
CREATE POLICY "Companies view their matches" ON matches
    FOR SELECT USING (
        vacancy_id IN (
            SELECT v.id FROM vacancies v
            JOIN company_members cm ON cm.company_id = v.company_id
            WHERE cm.user_id = auth.uid()
        )
    );

-- Systeem kan matches aanmaken (via service role)
CREATE POLICY "Service can insert matches" ON matches
    FOR INSERT WITH CHECK (true);

-- =============================================
-- MESSAGES
-- =============================================
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Match participants can view messages" ON messages
    FOR SELECT USING (
        match_id IN (
            -- Kandidaat
            SELECT m.id FROM matches m
            JOIN candidates c ON c.id = m.candidate_id
            WHERE c.user_id = auth.uid()
            UNION
            -- Bedrijf
            SELECT m.id FROM matches m
            JOIN vacancies v ON v.id = m.vacancy_id
            JOIN company_members cm ON cm.company_id = v.company_id
            WHERE cm.user_id = auth.uid()
        )
    );

CREATE POLICY "Match participants can send messages" ON messages
    FOR INSERT WITH CHECK (
        sender_id = auth.uid() AND
        match_id IN (
            SELECT m.id FROM matches m
            JOIN candidates c ON c.id = m.candidate_id
            WHERE c.user_id = auth.uid()
            UNION
            SELECT m.id FROM matches m
            JOIN vacancies v ON v.id = m.vacancy_id
            JOIN company_members cm ON cm.company_id = v.company_id
            WHERE cm.user_id = auth.uid()
        )
    );

-- =============================================
-- FEEDBACK EVENTS
-- =============================================
ALTER TABLE feedback_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own feedback" ON feedback_events
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view own feedback" ON feedback_events
    FOR SELECT USING (user_id = auth.uid());
