-- Photos and videos a company adds to a vacancy, shown in the candidate's swipe feed.
ALTER TABLE vacancies ADD COLUMN media text[] NOT NULL DEFAULT '{}' CHECK (cardinality(media) <= 6);

-- Public on purpose: this is promotional material. Only company members write, into their own folder.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('media', 'media', true, 31457280, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']);

CREATE POLICY media_company ON storage.objects FOR ALL TO authenticated
    USING (bucket_id = 'media' AND (storage.foldername(name))[1] IN (SELECT id::text FROM my_company_ids() AS id))
    WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] IN (SELECT id::text FROM my_company_ids() AS id));
