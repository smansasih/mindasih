-- ==============================================================================
-- MINDASIH - MODUL SUPERVISI LANJUTAN (OBSERVASI KELAS PEMBELAJARAN MENDALAM)
-- ==============================================================================
-- 1. Instrumen Prinsip Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan)
-- 2. Instrumen Pengalaman Belajar Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi)

CREATE TABLE IF NOT EXISTS public.classroom_observations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_plan_analysis_id UUID REFERENCES public.lesson_plan_analyses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
    headmaster_id UUID REFERENCES public.profiles(user_id) ON DELETE SET NULL,
    teacher_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    class_name TEXT NOT NULL,
    observation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    principles_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    experience_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    principles_notes TEXT,
    experience_notes TEXT,
    general_notes TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Pastikan kolom baru tersedia jika tabel sudah ada
ALTER TABLE public.classroom_observations ADD COLUMN IF NOT EXISTS principles_notes TEXT;
ALTER TABLE public.classroom_observations ADD COLUMN IF NOT EXISTS experience_notes TEXT;

-- Index untuk performa query
CREATE INDEX IF NOT EXISTS idx_classroom_observations_lpa ON public.classroom_observations(lesson_plan_analysis_id);
CREATE INDEX IF NOT EXISTS idx_classroom_observations_user_id ON public.classroom_observations(user_id);
CREATE INDEX IF NOT EXISTS idx_classroom_observations_headmaster_id ON public.classroom_observations(headmaster_id);
CREATE INDEX IF NOT EXISTS idx_classroom_observations_created_at ON public.classroom_observations(created_at DESC);

-- Aktifkan RLS
ALTER TABLE public.classroom_observations ENABLE ROW LEVEL SECURITY;

-- Policies RLS
DROP POLICY IF EXISTS "Teachers can view own classroom observations" ON public.classroom_observations;
CREATE POLICY "Teachers can view own classroom observations"
    ON public.classroom_observations FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Headmaster and Admin can view all classroom observations" ON public.classroom_observations;
CREATE POLICY "Headmaster and Admin can view all classroom observations"
    ON public.classroom_observations FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.name IN ('headmaster', 'admin', 'superadmin')
        )
    );

DROP POLICY IF EXISTS "Headmaster and Admin can insert classroom observations" ON public.classroom_observations;
CREATE POLICY "Headmaster and Admin can insert classroom observations"
    ON public.classroom_observations FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.name IN ('headmaster', 'admin', 'superadmin')
        )
    );

DROP POLICY IF EXISTS "Headmaster and Admin can update classroom observations" ON public.classroom_observations;
CREATE POLICY "Headmaster and Admin can update classroom observations"
    ON public.classroom_observations FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.name IN ('headmaster', 'admin', 'superadmin')
        )
    );

DROP POLICY IF EXISTS "Headmaster and Admin can delete classroom observations" ON public.classroom_observations;
CREATE POLICY "Headmaster and Admin can delete classroom observations"
    ON public.classroom_observations FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.name IN ('headmaster', 'admin', 'superadmin')
        )
    );
