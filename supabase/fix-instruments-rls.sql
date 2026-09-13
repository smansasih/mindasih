-- ==============================================================================
-- FIX PERMISSIONS & RLS FOR INSTRUMENTS, STAGES, & QUESTIONS
-- Jalankan script SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Berikan hak akses schema public ke service_role, authenticated, dan anon
GRANT USAGE ON SCHEMA public TO service_role, authenticated, anon;

-- 2. Berikan izin hak akses tabel instruments, instrument_stages, questions ke service_role & authenticated
GRANT ALL PRIVILEGES ON TABLE public.instruments TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.instruments TO authenticated;
GRANT SELECT ON TABLE public.instruments TO anon;

GRANT ALL PRIVILEGES ON TABLE public.instrument_stages TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.instrument_stages TO authenticated;
GRANT SELECT ON TABLE public.instrument_stages TO anon;

GRANT ALL PRIVILEGES ON TABLE public.questions TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.questions TO authenticated;
GRANT SELECT ON TABLE public.questions TO anon;

GRANT ALL PRIVILEGES ON TABLE public.app_settings TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.app_settings TO authenticated;
GRANT SELECT ON TABLE public.app_settings TO anon;

-- 3. Berikan izin sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role, authenticated;

-- 4. Enable RLS
ALTER TABLE public.instruments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instrument_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 5. Kebijakan RLS untuk tabel instruments
DROP POLICY IF EXISTS "Enable read access for all on instruments" ON public.instruments;
DROP POLICY IF EXISTS "Enable insert for admin on instruments" ON public.instruments;
DROP POLICY IF EXISTS "Enable update for admin on instruments" ON public.instruments;
DROP POLICY IF EXISTS "Enable delete for admin on instruments" ON public.instruments;
DROP POLICY IF EXISTS "Enable all access for admin on instruments" ON public.instruments;

CREATE POLICY "Enable read access for all on instruments"
ON public.instruments
FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Enable all access for admin on instruments"
ON public.instruments
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
);

-- 6. Kebijakan RLS untuk tabel instrument_stages
DROP POLICY IF EXISTS "Enable read access for all on instrument_stages" ON public.instrument_stages;
DROP POLICY IF EXISTS "Enable all access for admin on instrument_stages" ON public.instrument_stages;

CREATE POLICY "Enable read access for all on instrument_stages"
ON public.instrument_stages
FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Enable all access for admin on instrument_stages"
ON public.instrument_stages
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
);

-- 7. Kebijakan RLS untuk tabel questions
DROP POLICY IF EXISTS "Enable read access for all on questions" ON public.questions;
DROP POLICY IF EXISTS "Enable all access for admin on questions" ON public.questions;

CREATE POLICY "Enable read access for all on questions"
ON public.questions
FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Enable all access for admin on questions"
ON public.questions
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
);

-- 8. Kebijakan RLS untuk tabel app_settings
DROP POLICY IF EXISTS "Enable read access for all on app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "Enable all access for admin on app_settings" ON public.app_settings;

CREATE POLICY "Enable read access for all on app_settings"
ON public.app_settings
FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Enable all access for admin on app_settings"
ON public.app_settings
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profile_roles pr
    JOIN public.roles r ON pr.role_id = r.id
    JOIN public.profiles p ON pr.profile_id = p.id
    WHERE p.user_id = auth.uid() AND r.code IN ('SUPER_ADMIN', 'ADMIN', 'HEADMASTER')
  )
);
