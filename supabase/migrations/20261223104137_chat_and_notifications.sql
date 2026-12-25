-- =============================================
-- Chat Functionaliteit - Uitbreiding
-- =============================================

-- =============================================
-- Extra velden op messages (optioneel)
-- =============================================
ALTER TABLE messages ADD COLUMN IF NOT EXISTS message_type TEXT DEFAULT 'text';
-- message_type: 'text', 'system', 'file'

-- =============================================
-- Chat overzicht view (laatste bericht per match)
-- =============================================
CREATE OR REPLACE VIEW chat_overview AS
SELECT 
    m.id AS match_id,
    m.candidate_id,
    m.vacancy_id,
    m.score,
    m.matched_at,
    c.name AS candidate_name,
    c.photo_url AS candidate_photo,
    v.title AS vacancy_title,
    comp.name AS company_name,
    comp.logo_url AS company_logo,
    (
        SELECT content FROM messages 
        WHERE match_id = m.id 
        ORDER BY created_at DESC LIMIT 1
    ) AS last_message,
    (
        SELECT created_at FROM messages 
        WHERE match_id = m.id 
        ORDER BY created_at DESC LIMIT 1
    ) AS last_message_at,
    (
        SELECT COUNT(*) FROM messages 
        WHERE match_id = m.id AND read = FALSE AND sender_id != auth.uid()
    ) AS unread_count
FROM matches m
JOIN candidates c ON c.id = m.candidate_id
JOIN vacancies v ON v.id = m.vacancy_id
JOIN companies comp ON comp.id = v.company_id
WHERE m.status = 'matched';

-- =============================================
-- Functie: Markeer berichten als gelezen
-- =============================================
CREATE OR REPLACE FUNCTION mark_messages_as_read(p_match_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE messages
    SET read = TRUE
    WHERE match_id = p_match_id
      AND sender_id != auth.uid()
      AND read = FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- Functie: Stuur een bericht
-- =============================================
CREATE OR REPLACE FUNCTION send_message(
    p_match_id UUID,
    p_content TEXT
)
RETURNS UUID AS $$
DECLARE
    new_message_id UUID;
    v_sender_id UUID;
BEGIN
    v_sender_id := auth.uid();
    
    -- Check of gebruiker deel uitmaakt van de match
    IF NOT EXISTS (
        SELECT 1 FROM matches m
        JOIN candidates c ON c.id = m.candidate_id
        WHERE m.id = p_match_id AND c.user_id = v_sender_id
        UNION
        SELECT 1 FROM matches m
        JOIN vacancies v ON v.id = m.vacancy_id
        JOIN company_members cm ON cm.company_id = v.company_id
        WHERE m.id = p_match_id AND cm.user_id = v_sender_id
    ) THEN
        RAISE EXCEPTION 'Not a participant of this match';
    END IF;

    INSERT INTO messages (match_id, sender_id, content)
    VALUES (p_match_id, v_sender_id, p_content)
    RETURNING id INTO new_message_id;

    RETURN new_message_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- Realtime inschakelen voor messages
-- =============================================
-- In Supabase Dashboard: 
-- Database → Replication → messages → Enable

-- =============================================
-- Trigger: Update match bij nieuw bericht
-- =============================================
CREATE OR REPLACE FUNCTION on_new_message()
RETURNS TRIGGER AS $$
BEGIN
    -- Optioneel: update een last_message_at op matches
    UPDATE matches 
    SET matched_at = matched_at  -- dummy update om realtime te triggeren
    WHERE id = NEW.match_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_new_message
    AFTER INSERT ON messages
    FOR EACH ROW EXECUTE FUNCTION on_new_message();
-- =============================================
-- Push Notificaties - Database Setup
-- =============================================

-- Tabel voor device tokens
CREATE TABLE IF NOT EXISTS push_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    platform TEXT NOT NULL,  -- 'ios', 'android', 'web'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, token)
);

ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own tokens" ON push_tokens
    FOR ALL USING (user_id = auth.uid());

-- =============================================
-- Notificatie types
-- =============================================
CREATE TYPE notification_type AS ENUM (
    'new_match',
    'new_message',
    'new_vacancy_match',
    'profile_view'
);

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notifications" ON notifications
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users update own notifications" ON notifications
    FOR UPDATE USING (user_id = auth.uid());

-- =============================================
-- Trigger: Notificatie bij nieuwe match
-- =============================================
CREATE OR REPLACE FUNCTION notify_new_match()
RETURNS TRIGGER AS $$
DECLARE
    v_candidate_user_id UUID;
    v_company_user_ids UUID[];
    v_vacancy_title TEXT;
    v_candidate_name TEXT;
BEGIN
    -- Haal gegevens op
    SELECT c.user_id, c.name INTO v_candidate_user_id, v_candidate_name
    FROM candidates c WHERE c.id = NEW.candidate_id;
    
    SELECT v.title INTO v_vacancy_title
    FROM vacancies v WHERE v.id = NEW.vacancy_id;

    -- Notificatie voor kandidaat
    INSERT INTO notifications (user_id, type, title, body, data)
    VALUES (
        v_candidate_user_id,
        'new_match',
        'Nieuwe match!',
        'Je hebt een match met ' || v_vacancy_title,
        json_build_object('match_id', NEW.id, 'vacancy_id', NEW.vacancy_id)
    );

    -- Notificatie voor bedrijfsleden
    SELECT ARRAY_AGG(cm.user_id) INTO v_company_user_ids
    FROM vacancies v
    JOIN company_members cm ON cm.company_id = v.company_id
    WHERE v.id = NEW.vacancy_id;

    IF v_company_user_ids IS NOT NULL THEN
        INSERT INTO notifications (user_id, type, title, body, data)
        SELECT 
            unnest(v_company_user_ids),
            'new_match',
            'Nieuwe kandidaat match',
            v_candidate_name || ' heeft gematcht op ' || v_vacancy_title,
            json_build_object('match_id', NEW.id, 'candidate_id', NEW.candidate_id);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_match_create_notification
    AFTER INSERT ON matches
    FOR EACH ROW EXECUTE FUNCTION notify_new_match();

-- =============================================
-- Trigger: Notificatie bij nieuw bericht
-- =============================================
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
DECLARE
    v_recipient_id UUID;
    v_sender_name TEXT;
BEGIN
    -- Bepaal de ontvanger
    SELECT 
        CASE 
            WHEN c.user_id = NEW.sender_id THEN cm.user_id
            ELSE c.user_id
        END
    INTO v_recipient_id
    FROM matches m
    JOIN candidates c ON c.id = m.candidate_id
    JOIN vacancies v ON v.id = m.vacancy_id
    JOIN company_members cm ON cm.company_id = v.company_id
    WHERE m.id = NEW.match_id
    LIMIT 1;

    IF v_recipient_id IS NOT NULL AND v_recipient_id != NEW.sender_id THEN
        INSERT INTO notifications (user_id, type, title, body, data)
        VALUES (
            v_recipient_id,
            'new_message',
            'Nieuw bericht',
            LEFT(NEW.content, 100),
            json_build_object('match_id', NEW.match_id, 'message_id', NEW.id)
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_message_create_notification
    AFTER INSERT ON messages
    FOR EACH ROW EXECUTE FUNCTION notify_new_message();
