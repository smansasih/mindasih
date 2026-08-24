-- Menambahkan Mata Pelajaran / Jabatan Guru: Kimia, Informatika, Muatan Lokal
-- Jalankan di SQL Editor Supabase jika diperlukan untuk environment baru.

INSERT INTO public.positions (name, category, is_active)
SELECT 'Guru Kimia', 'EDUCATOR', true
WHERE NOT EXISTS (
    SELECT 1 FROM public.positions WHERE name = 'Guru Kimia'
);

INSERT INTO public.positions (name, category, is_active)
SELECT 'Guru Informatika', 'EDUCATOR', true
WHERE NOT EXISTS (
    SELECT 1 FROM public.positions WHERE name = 'Guru Informatika'
);

INSERT INTO public.positions (name, category, is_active)
SELECT 'Guru Muatan Lokal', 'EDUCATOR', true
WHERE NOT EXISTS (
    SELECT 1 FROM public.positions WHERE name = 'Guru Muatan Lokal'
);
