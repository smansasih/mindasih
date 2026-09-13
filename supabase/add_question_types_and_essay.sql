-- Migration: Dukungan Tipe Butir Pertanyaan (Pernyataan & Uraian)
-- Jalankan file ini di Supabase SQL Editor jika ingin menambahkan kolom resmi ke tabel DB.

ALTER TABLE IF EXISTS public.questions
ADD COLUMN IF NOT EXISTS question_type text DEFAULT 'statement',
ADD COLUMN IF NOT EXISTS options jsonb DEFAULT '[]'::jsonb;

ALTER TABLE IF EXISTS public.user_responses
ADD COLUMN IF NOT EXISTS text_response text;
