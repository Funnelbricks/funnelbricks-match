-- Offer stage and the moment each stage was first reached, for the pipeline ratios
ALTER TYPE match_status ADD VALUE IF NOT EXISTS 'offer';
ALTER TABLE matches
    ADD COLUMN shortlisted_at TIMESTAMPTZ,
    ADD COLUMN interviewed_at TIMESTAMPTZ,
    ADD COLUMN offered_at TIMESTAMPTZ,
    ADD COLUMN hired_at TIMESTAMPTZ;

-- Same rules as src/lib/ratios.ts stageStamps()
CREATE FUNCTION stamp_match_stage() RETURNS TRIGGER AS $$
DECLARE
    reached int := CASE NEW.status::text WHEN 'matched' THEN 0 WHEN 'shortlist' THEN 1 WHEN 'interview' THEN 2 WHEN 'offer' THEN 3 WHEN 'hired' THEN 4 END;
BEGIN
    -- rejected keeps the history; moving back is a correction and clears what was not reached
    IF reached IS NOT NULL THEN
        NEW.shortlisted_at := CASE WHEN reached >= 1 THEN COALESCE(NEW.shortlisted_at, NOW()) END;
        NEW.interviewed_at := CASE WHEN reached >= 2 THEN COALESCE(NEW.interviewed_at, NOW()) END;
        NEW.offered_at := CASE WHEN reached >= 3 THEN COALESCE(NEW.offered_at, NOW()) END;
        NEW.hired_at := CASE WHEN reached >= 4 THEN COALESCE(NEW.hired_at, NOW()) END;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;
CREATE TRIGGER trigger_match_stage BEFORE UPDATE OF status ON matches
    FOR EACH ROW EXECUTE FUNCTION stamp_match_stage();
