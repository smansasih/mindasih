-- ==============================================================================
-- FIX PERMISSIONS & RLS FOR MULTI-SCHOOL (TABLE: schools & positions)
-- Jalankan script SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Berikan hak akses schema public ke semua role
GRANT USAGE ON SCHEMA public TO service_role, authenticated, anon;

-- 2. Berikan izin lengkap CRUD pada tabel schools ke service_role dan authenticated
GRANT ALL PRIVILEGES ON TABLE public.schools TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.schools TO authenticated;
GRANT SELECT ON TABLE public.schools TO anon;

-- 3. Berikan izin lengkap pada tabel positions & profiles jika diperlukan
GRANT ALL PRIVILEGES ON TABLE public.positions TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.positions TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.profiles TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.profile_roles TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.roles TO service_role;

-- 4. Berikan izin sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role, authenticated;

-- 5. Default Privileges untuk objek baru di masa mendatang
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

-- 6. Konfigurasi Row Level Security (RLS) pada tabel schools
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;

-- Drop policy lama agar tidak duplikat
DROP POLICY IF EXISTS "Enable read access for all users on schools" ON public.schools;
DROP POLICY IF EXISTS "Enable all access for Super Admin on schools" ON public.schools;
DROP POLICY IF EXISTS "Enable all for service_role on schools" ON public.schools;

-- Policy 1: Semua pengguna (dan publik) bisa membaca data sekolah
CREATE POLICY "Enable read access for all users on schools"
ON public.schools
FOR SELECT
TO authenticated, anon
USING (true);

-- Policy 2: Super Admin memiliki hak penuh (INSERT, UPDATE, DELETE) pada tabel schools
CREATE POLICY "Enable all access for Super Admin on schools"
ON public.schools
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code = 'SUPER_ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code = 'SUPER_ADMIN'
  )
);
