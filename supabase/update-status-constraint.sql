-- ==============================================================================
-- MINDASIH - PERBARUI CHECK CONSTRAINT STATUS TABEL lesson_plan_analyses
-- ==============================================================================
-- Jalankan skrip ini di SQL Editor Supabase untuk mendukung status 'revision' dan 'approved'

-- 1. Hapus constraint lama
ALTER TABLE public.lesson_plan_analyses 
DROP CONSTRAINT IF EXISTS lesson_plan_analyses_status_check;

-- 2. Tambahkan constraint baru yang mencakup 'revision' dan 'approved'
ALTER TABLE public.lesson_plan_analyses 
ADD CONSTRAINT lesson_plan_analyses_status_check 
CHECK (status IN ('draft', 'submitted', 'revision', 'approved', 'reviewed'));
