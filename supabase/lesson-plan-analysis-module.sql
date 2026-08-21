-- ==============================================================================
-- MINDASIH - MODUL ANALISIS PERENCANAAN PEMBELAJARAN TERINTEGRASI PPB (KHUSUS GURU)
-- ==============================================================================

-- 1. Buat Tabel public.lesson_plan_analyses
CREATE TABLE IF NOT EXISTS public.lesson_plan_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
    teacher_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    class_name TEXT NOT NULL,
    analysis_date DATE NOT NULL DEFAULT CURRENT_DATE,
    pdf_file_url TEXT,
    pdf_file_name TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'revision', 'approved', 'reviewed')),
    headmaster_id UUID REFERENCES public.profiles(user_id) ON DELETE SET NULL,
    headmaster_notes TEXT,
    headmaster_reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 1.1 Pastikan check constraint status diperbarui untuk tabel yang sudah ada
ALTER TABLE public.lesson_plan_analyses DROP CONSTRAINT IF EXISTS lesson_plan_analyses_status_check;
ALTER TABLE public.lesson_plan_analyses ADD CONSTRAINT lesson_plan_analyses_status_check 
    CHECK (status IN ('draft', 'submitted', 'revision', 'approved', 'reviewed'));

-- 2. Index untuk performa query
CREATE INDEX IF NOT EXISTS idx_lesson_plan_analyses_user_id ON public.lesson_plan_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_plan_analyses_status ON public.lesson_plan_analyses(status);
CREATE INDEX IF NOT EXISTS idx_lesson_plan_analyses_created_at ON public.lesson_plan_analyses(created_at DESC);

-- 3. Aktifkan RLS
ALTER TABLE public.lesson_plan_analyses ENABLE ROW LEVEL SECURITY;

-- 4. Policies RLS
DROP POLICY IF EXISTS "Teachers can view own lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Teachers can view own lesson plan analyses"
    ON public.lesson_plan_analyses FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Teachers can insert own lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Teachers can insert own lesson plan analyses"
    ON public.lesson_plan_analyses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Teachers can update own lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Teachers can update own lesson plan analyses"
    ON public.lesson_plan_analyses FOR UPDATE
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Teachers can delete own draft lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Teachers can delete own draft lesson plan analyses"
    ON public.lesson_plan_analyses FOR DELETE
    USING (auth.uid() = user_id AND status = 'draft');

DROP POLICY IF EXISTS "Headmaster and Admin can view all lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Headmaster and Admin can view all lesson plan analyses"
    ON public.lesson_plan_analyses FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.code IN ('HEADMASTER', 'SUPER_ADMIN')
        )
    );

DROP POLICY IF EXISTS "Headmaster and Admin can update all lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Headmaster and Admin can update all lesson plan analyses"
    ON public.lesson_plan_analyses FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.code IN ('HEADMASTER', 'SUPER_ADMIN')
        )
    );

DROP POLICY IF EXISTS "Headmaster and Admin can delete lesson plan analyses" ON public.lesson_plan_analyses;
CREATE POLICY "Headmaster and Admin can delete lesson plan analyses"
    ON public.lesson_plan_analyses FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM profile_roles pr
            JOIN roles r ON pr.role_id = r.id
            JOIN profiles p ON pr.profile_id = p.id
            WHERE p.user_id = auth.uid() AND r.code IN ('HEADMASTER', 'SUPER_ADMIN')
        )
    );

-- 5. Berikan Hak Akses ke role database
GRANT ALL ON TABLE public.lesson_plan_analyses TO authenticated;
GRANT ALL ON TABLE public.lesson_plan_analyses TO service_role;

-- 6. Daftarkan / Pastikan Instrumen ini tercatat juga di master `instruments`
DO $$
DECLARE
    v_inst_id UUID;
    v_stage_id UUID;
BEGIN
    -- Cek atau buat instrumen master
    IF NOT EXISTS (SELECT 1 FROM public.instruments WHERE title = 'Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB') THEN
        INSERT INTO public.instruments (title, description, is_active, target_role)
        VALUES (
            'Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB',
            'Instrumen telaah rencana pembelajaran (Modul Ajar/RPP) terintegrasi Pola Pikir Bertumbuh (PPB) dengan 10 butir aspek kritis, bukti teks/kalimat dalam dokumen, dan catatan supervisi Kepala Sekolah.',
            true,
            'Guru'
        ) RETURNING id INTO v_inst_id;

        INSERT INTO public.instrument_stages (instrument_id, stage_number, title, description, required_questions_count)
        VALUES (v_inst_id, 1, '10 Aspek Telaah Perencanaan Pembelajaran Terintegrasi PPB', 'Guru memilih Ya/Tidak dan mencantumkan bukti kalimat dari RPP. Kepala Sekolah memberikan catatan kritis dan saran perbaikan.', 10)
        RETURNING id INTO v_stage_id;

        INSERT INTO public.questions (stage_id, question_text, order_number) VALUES
        (v_stage_id, 'Kegiatan pembelajaran diawali dengan pertanyaan pemantik yang mengaitkan materi dengan kehidupan nyata murid agar murid menyadari relevansi materi tersebut bagi kehidupannya.', 1),
        (v_stage_id, 'Kegiatan pembelajaran memuat tugas/proyek/aktivitas dengan tingkat kesulitan berjenjang (scaffolding), di mana murid berkesempatan untuk mencoba dan berusaha.', 2),
        (v_stage_id, 'Kegiatan pembelajaran memberi ruang murid memetakan potensi kesulitan yang mungkin muncul, sehingga mental mereka siap (resilien) dan tidak kaget saat benar-benar menghadapi hambatan.', 3),
        (v_stage_id, 'Kegiatan pembelajaran memberikan tantangan berpikir pada murid.', 4),
        (v_stage_id, 'Kegiatan pembelajaran memberikan ruang bagi murid untuk mencoba dan melakukan kesalahan.', 5),
        (v_stage_id, 'Kegiatan pembelajaran memberikan kesempatan dan dorongan untuk mengevaluasi strategi berpikirnya.', 6),
        (v_stage_id, 'Kegiatan pembelajaran dapat memberikan lingkungan aman bagi murid untuk mencoba dan gagal.', 7),
        (v_stage_id, 'Terdapat ruang bagi murid untuk melakukan refleksi atas proses dan hasil belajar.', 8),
        (v_stage_id, 'Terdapat ruang bagi pendidik untuk memberikan umpan balik yang berfokus pada strategi dan usaha murid.', 9),
        (v_stage_id, 'Kegiatan pembelajaran di akhiri dengan pertanyaan pemantik yang lebih mendalam sehingga murid menyadari evolusi belajarnya.', 10);
    END IF;
END $$;
