-- Company details asked during onboarding
ALTER TABLE companies
    ADD COLUMN kvk TEXT CHECK (kvk ~ '^[0-9]{8}$'),
    ADD COLUMN city TEXT,
    ADD COLUMN sector TEXT,
    ADD COLUMN size TEXT,
    ADD COLUMN contact_name TEXT;

-- Private CV files, one folder per user; candidates.cv_url holds the path
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cvs', 'cvs', false, 5242880, ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

CREATE POLICY cv_own ON storage.objects FOR ALL TO authenticated
    USING (bucket_id = 'cvs' AND (storage.foldername(name))[1] = auth.uid()::text)
    WITH CHECK (bucket_id = 'cvs' AND (storage.foldername(name))[1] = auth.uid()::text);
-- A company reads a CV only after a match
CREATE POLICY cv_matched ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'cvs' AND (storage.foldername(name))[1] IN
        (SELECT user_id::text FROM candidates WHERE id IN (SELECT my_matched_candidate_ids())));
