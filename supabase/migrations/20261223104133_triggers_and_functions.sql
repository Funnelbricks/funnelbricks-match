-- =============================================
-- Database Triggers
-- Job Matching App
-- =============================================

-- =============================================
-- 1. Auto-update updated_at
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_candidates
    BEFORE UPDATE ON candidates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_vacancies
    BEFORE UPDATE ON vacancies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- 2. Automatisch Match aanmaken bij wederzijdse swipe
-- =============================================
CREATE OR REPLACE FUNCTION check_mutual_swipe()
RETURNS TRIGGER AS $$
DECLARE
    mutual_exists BOOLEAN;
BEGIN
    -- Alleen bij swipe right
    IF NEW.direction != 'right' THEN
        RETURN NEW;
    END IF;

    -- Check of het bedrijf ook interesse heeft getoond
    -- (in dit model: bedrijf moet ook geswipet hebben of auto-match bij hoge score)
    -- Voor nu: match direct bij kandidaat swipe right (bedrijf ziet daarna)
    -- Alternatief: beide moeten swipen

    -- Check of er al een match is
    SELECT EXISTS(
        SELECT 1 FROM matches 
        WHERE candidate_id = NEW.candidate_id 
        AND vacancy_id = NEW.vacancy_id
    ) INTO mutual_exists;

    IF NOT mutual_exists THEN
        INSERT INTO matches (candidate_id, vacancy_id, status, matched_at)
        VALUES (NEW.candidate_id, NEW.vacancy_id, 'matched', NOW());
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_swipe_create_match
    AFTER INSERT ON swipes
    FOR EACH ROW EXECUTE FUNCTION check_mutual_swipe();

-- =============================================
-- 3. Update last_active bij activiteit
-- =============================================
CREATE OR REPLACE FUNCTION update_last_active()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE users SET last_active = NOW() WHERE id = NEW.user_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Bij nieuwe swipe
CREATE TRIGGER update_active_on_swipe
    AFTER INSERT ON swipes
    FOR EACH ROW
    EXECUTE FUNCTION update_last_active();

-- =============================================
-- 4. Log feedback event bij swipe
-- =============================================
CREATE OR REPLACE FUNCTION log_swipe_feedback()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO feedback_events (user_id, event_type, created_at)
    SELECT c.user_id, 
           CASE WHEN NEW.direction = 'right' THEN 'swipe_right' ELSE 'swipe_left' END,
           NOW()
    FROM candidates c
    WHERE c.id = NEW.candidate_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_swipe_log_feedback
    AFTER INSERT ON swipes
    FOR EACH ROW EXECUTE FUNCTION log_swipe_feedback();

-- =============================================
-- 5. Voorkom dubbele swipes
-- =============================================
CREATE OR REPLACE FUNCTION prevent_duplicate_swipe()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM swipes 
        WHERE candidate_id = NEW.candidate_id 
        AND vacancy_id = NEW.vacancy_id
    ) THEN
        RAISE EXCEPTION 'Already swiped on this vacancy';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_duplicate_swipe
    BEFORE INSERT ON swipes
    FOR EACH ROW EXECUTE FUNCTION prevent_duplicate_swipe();

-- =============================================
-- 6. Notificatie placeholder (kan later uitgebreid worden)
-- =============================================
CREATE OR REPLACE FUNCTION notify_on_match()
RETURNS TRIGGER AS $$
BEGIN
    -- Hier kun je later een notificatie triggeren
    -- Bijv. via pg_net of een edge function
    PERFORM pg_notify('new_match', json_build_object(
        'match_id', NEW.id,
        'candidate_id', NEW.candidate_id,
        'vacancy_id', NEW.vacancy_id
    )::text);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_match_notify
    AFTER INSERT ON matches
    FOR EACH ROW EXECUTE FUNCTION notify_on_match();
