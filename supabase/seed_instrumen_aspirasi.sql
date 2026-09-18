-- ==============================================================================
-- SEED / UPDATE INSTRUMEN PEMETAAN ASPIRASI WARGA SATUAN PENDIDIKAN (LK 05)
-- Target: Seluruh Warga Sekolah (Guru, Tendik, Siswa, Orang Tua, Wali Siswa, Komite)
-- 2 Butir Pertanyaan dengan Jawaban Uraian
-- ==============================================================================

DO $$
DECLARE
  v_instrument_id uuid;
  v_stage_id uuid;
BEGIN
  -- 1. Pastikan instrumen ada dengan target_role 'Warga Sekolah'
  SELECT id INTO v_instrument_id
  FROM public.instruments
  WHERE title ILIKE '%Pemetaan Aspirasi%'
  LIMIT 1;

  IF v_instrument_id IS NULL THEN
    INSERT INTO public.instruments (
      title,
      description,
      target_role,
      is_active
    ) VALUES (
      'Pemetaan Aspirasi Warga Satuan Pendidikan',
      'Instrumen penjaringan aspirasi seluruh warga sekolah (Guru, Tendik, Siswa, Orang Tua, Wali Siswa, Komite) terkait arah pengembangan visi, misi, dan tujuan satuan pendidikan.',
      'Warga Sekolah',
      true
    ) RETURNING id INTO v_instrument_id;
  ELSE
    UPDATE public.instruments
    SET 
      title = 'Pemetaan Aspirasi Warga Satuan Pendidikan',
      description = 'Instrumen penjaringan aspirasi seluruh warga sekolah (Guru, Tendik, Siswa, Orang Tua, Wali Siswa, Komite) terkait arah pengembangan visi, misi, dan tujuan satuan pendidikan.',
      target_role = 'Warga Sekolah',
      is_active = true
    WHERE id = v_instrument_id;
  END IF;

  -- 2. Pastikan tahapan (stage) ada
  SELECT id INTO v_stage_id
  FROM public.instrument_stages
  WHERE instrument_id = v_instrument_id AND stage_number = 1
  LIMIT 1;

  IF v_stage_id IS NULL THEN
    INSERT INTO public.instrument_stages (
      instrument_id,
      stage_number,
      title,
      description,
      required_questions_count
    ) VALUES (
      v_instrument_id,
      1,
      'Penjaringan Aspirasi & Masukan Warga Sekolah',
      'Isi uraian aspirasi, harapan, dan permasalahan terkait pengembangan visi, misi, dan tujuan satuan pendidikan.',
      2
    ) RETURNING id INTO v_stage_id;
  ELSE
    UPDATE public.instrument_stages
    SET
      title = 'Penjaringan Aspirasi & Masukan Warga Sekolah',
      description = 'Isi uraian aspirasi, harapan, dan permasalahan terkait pengembangan visi, misi, dan tujuan satuan pendidikan.',
      required_questions_count = 2
    WHERE id = v_stage_id;
  END IF;

  -- 3. Pastikan 2 butir pertanyaan uraian ada
  -- Butir 1
  IF NOT EXISTS (SELECT 1 FROM public.questions WHERE stage_id = v_stage_id AND order_number = 1) THEN
    INSERT INTO public.questions (
      stage_id,
      order_number,
      question_text,
      question_type
    ) VALUES (
      v_stage_id,
      1,
      '[TIPE:URAIAN] Aspirasi & Harapan: Tuliskan aspirasi, harapan, dan kebutuhan Anda untuk kemajuan serta pengembangan satuan pendidikan (sekolah) ke depan.',
      'essay'
    );
  ELSE
    UPDATE public.questions
    SET 
      question_text = '[TIPE:URAIAN] Aspirasi & Harapan: Tuliskan aspirasi, harapan, dan kebutuhan Anda untuk kemajuan serta pengembangan satuan pendidikan (sekolah) ke depan.',
      question_type = 'essay'
    WHERE stage_id = v_stage_id AND order_number = 1;
  END IF;

  -- Butir 2
  IF NOT EXISTS (SELECT 1 FROM public.questions WHERE stage_id = v_stage_id AND order_number = 2) THEN
    INSERT INTO public.questions (
      stage_id,
      order_number,
      question_text,
      question_type
    ) VALUES (
      v_stage_id,
      2,
      '[TIPE:URAIAN] Permasalahan & Kendala: Tuliskan kendala, tantangan, atau permasalahan yang menurut Anda perlu menjadi perhatian dan perbaikan sekolah saat ini.',
      'essay'
    );
  ELSE
    UPDATE public.questions
    SET 
      question_text = '[TIPE:URAIAN] Permasalahan & Kendala: Tuliskan kendala, tantangan, atau permasalahan yang menurut Anda perlu menjadi perhatian dan perbaikan sekolah saat ini.',
      question_type = 'essay'
    WHERE stage_id = v_stage_id AND order_number = 2;
  END IF;

END $$;
