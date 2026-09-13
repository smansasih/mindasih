-- ==============================================================================
-- ADD COMMITTEE / COMMUNITY ROLE & POSITIONS
-- Jalankan script SQL ini di Supabase Dashboard -> SQL Editor -> Run
-- ==============================================================================

-- 1. Masukkan role COMMITTEE ke tabel roles
INSERT INTO public.roles (code, name, description)
VALUES (
  'COMMITTEE',
  'Komite / Masyarakat',
  'Komite sekolah, tokoh masyarakat, atau perwakilan orang tua/wali.'
)
ON CONFLICT (code) DO UPDATE 
SET name = EXCLUDED.name, description = EXCLUDED.description;

-- 2. Masukkan posisi / jabatan default untuk Komite & Masyarakat
INSERT INTO public.positions (name, category, is_active)
VALUES 
  ('Pengurus Komite Sekolah', 'COMMUNITY', true),
  ('Anggota Komite Sekolah', 'COMMUNITY', true),
  ('Tokoh Masyarakat / Mitra', 'COMMUNITY', true),
  ('Perwakilan Orang Tua / Wali', 'COMMUNITY', true)
ON CONFLICT DO NOTHING;
