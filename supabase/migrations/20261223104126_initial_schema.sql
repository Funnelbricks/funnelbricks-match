-- =============================================
-- Job Matching App - Database Schema
-- Supabase / PostgreSQL
-- =============================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;  -- voor pgvector (semantic search)

-- =============================================
-- ENUMS
-- =============================================
CREATE TYPE user_role AS ENUM ('candidate', 'company_admin', 'recruiter', 'q4s_recruiter', 'admin');
CREATE TYPE remote_type AS ENUM ('remote', 'hybrid', 'onsite');
CREATE TYPE experience_level AS ENUM ('junior', 'medior', 'senior');
CREATE TYPE contract_type AS ENUM ('vast', 'tijdelijk', 'freelance', 'stage');
CREATE TYPE vacancy_status AS ENUM ('draft', 'active', 'paused', 'closed');
CREATE TYPE match_status AS ENUM ('pending', 'matched', 'rejected', 'hired');
CREATE TYPE swipe_direction AS ENUM ('left', 'right');

-- =============================================
-- USERS & AUTH
-- =============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'candidate',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_active TIMESTAMPTZ DEFAULT NOW(),
    onboarding_completed BOOLEAN DEFAULT FALSE
);

-- =============================================
-- CANDIDATES
-- =============================================
CREATE TABLE candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    name TEXT NOT NULL,
    photo_url TEXT,
    summary TEXT,
    skills TEXT[] DEFAULT '{}',
    experience_level experience_level DEFAULT 'medior',
    salary_min INTEGER,
    salary_max INTEGER,
    remote_preference remote_type DEFAULT 'hybrid',
    location TEXT,
    cv_url TEXT,
    linkedin_url TEXT,
    -- Feedback learning
    skill_boost JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- COMPANIES
-- =============================================
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    logo_url TEXT,
    description TEXT,
    website TEXT,
    plan TEXT DEFAULT 'free',  -- free / pro / team
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE company_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'recruiter',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(company_id, user_id)
);

-- =============================================
-- VACANCIES
-- =============================================
CREATE TABLE vacancies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    skills TEXT[] DEFAULT '{}',
    must_have_skills TEXT[] DEFAULT '{}',
    location TEXT,
    remote_type remote_type DEFAULT 'hybrid',
    salary_min INTEGER,
    salary_max INTEGER,
    experience_level experience_level DEFAULT 'medior',
    contract_type contract_type DEFAULT 'vast',
    status vacancy_status DEFAULT 'active',
    -- Voor semantic search
    embedding vector(384),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- SWIPES & MATCHES
-- =============================================
CREATE TABLE swipes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    vacancy_id UUID REFERENCES vacancies(id) ON DELETE CASCADE,
    direction swipe_direction NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(candidate_id, vacancy_id)
);

CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    vacancy_id UUID REFERENCES vacancies(id) ON DELETE CASCADE,
    score DECIMAL(5,2),
    score_breakdown JSONB,
    status match_status DEFAULT 'matched',
    matched_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(candidate_id, vacancy_id)
);

-- =============================================
-- CHAT
-- =============================================
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id),
    content TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- FEEDBACK (voor learning)
-- =============================================
CREATE TABLE feedback_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    match_id UUID REFERENCES matches(id),
    event_type TEXT NOT NULL,  -- swipe_right, swipe_left, chat, hired, rejected
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_vacancies_company ON vacancies(company_id);
CREATE INDEX idx_vacancies_status ON vacancies(status);
CREATE INDEX idx_swipes_candidate ON swipes(candidate_id);
CREATE INDEX idx_matches_candidate ON matches(candidate_id);
CREATE INDEX idx_matches_vacancy ON matches(vacancy_id);
CREATE INDEX idx_messages_match ON messages(match_id);
CREATE INDEX idx_company_members_user ON company_members(user_id);

-- Vector index voor semantic search
CREATE INDEX idx_vacancies_embedding ON vacancies 
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- =============================================
-- ROW LEVEL SECURITY (Supabase)
-- =============================================
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Kandidaten zien alleen hun eigen data
CREATE POLICY "Candidates can view own profile" ON candidates
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Candidates can update own profile" ON candidates
    FOR UPDATE USING (user_id = auth.uid());

-- Bedrijven zien hun eigen vacatures
CREATE POLICY "Company members can manage vacancies" ON vacancies
    FOR ALL USING (
        company_id IN (
            SELECT company_id FROM company_members WHERE user_id = auth.uid()
        )
    );
