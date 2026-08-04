-- ==============================================================================
-- MINDASIH - KOSONGKAN DESKRIPSI TAHAP INSTRUMEN (STAGE DESCRIPTIONS)
-- ==============================================================================

UPDATE public.instrument_stages 
SET description = ''
WHERE description IS NOT NULL;
