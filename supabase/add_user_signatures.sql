-- ==============================================================================
-- Modul Tanda Tangan Digital & Barcode Pengesahan Guru & Tendik (MINDASIH)
-- ==============================================================================

-- 1. Memastikan Storage Bucket 'public_assets' siap dan dapat diakses publik
INSERT INTO storage.buckets (id, name, public) 
VALUES ('public_assets', 'public_assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Kebijakan RLS Storage untuk folder signatures
-- Mengizinkan akses baca untuk semua orang
DROP POLICY IF EXISTS "Public read access for signatures" ON storage.objects;
CREATE POLICY "Public read access for signatures"
ON storage.objects FOR SELECT
USING (bucket_id = 'public_assets');

-- Mengizinkan upload tanda tangan bagi pengguna yang terotentikasi / service role
DROP POLICY IF EXISTS "Authenticated users can upload signatures" ON storage.objects;
CREATE POLICY "Authenticated users can upload signatures"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'public_assets');

DROP POLICY IF EXISTS "Authenticated users can update signatures" ON storage.objects;
CREATE POLICY "Authenticated users can update signatures"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'public_assets');

DROP POLICY IF EXISTS "Authenticated users can delete signatures" ON storage.objects;
CREATE POLICY "Authenticated users can delete signatures"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'public_assets');

-- 3. Catatan Penyimpanan:
-- Tanda tangan digital / barcode masing-masing user disimpan di tabel `app_settings`
-- dengan format key:
--   `user_signature_{user_id}`
-- dan value berupa JSONB:
--   {
--     "url": "https://.../public_assets/signatures/user_...png",
--     "base64": "data:image/png;base64,...",
--     "updated_at": "2026-09-04T12:00:00.000Z",
--     "user_id": "...",
--     "full_name": "...",
--     "employee_number": "..."
--   }
