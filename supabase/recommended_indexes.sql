-- ============================================================================
-- MINDASIH - Rekomendasi Index PostgreSQL / Supabase
-- Jalankan secara manual di Supabase Dashboard -> SQL Editor.
-- Menggunakan CREATE INDEX IF NOT EXISTS agar aman dan tidak menghapus data.
-- ============================================================================

-- 1. Profiles & Roles (sering difilter per school_id, user_id, dan join profile_roles)
CREATE INDEX IF NOT EXISTS idx_profiles_school_id
  ON public.profiles (school_id);

CREATE INDEX IF NOT EXISTS idx_profiles_user_id
  ON public.profiles (user_id);

CREATE INDEX IF NOT EXISTS idx_profile_roles_profile_id
  ON public.profile_roles (profile_id);

CREATE INDEX IF NOT EXISTS idx_profile_roles_role_id
  ON public.profile_roles (role_id);

-- 2. Instruments, Stages & Questions
CREATE INDEX IF NOT EXISTS idx_instruments_active_role_created
  ON public.instruments (is_active, target_role, created_at);

CREATE INDEX IF NOT EXISTS idx_instrument_stages_instrument_stage
  ON public.instrument_stages (instrument_id, stage_number);

CREATE INDEX IF NOT EXISTS idx_questions_stage_order
  ON public.questions (stage_id, order_number);

-- 3. User Instrument Progress & Responses
CREATE INDEX IF NOT EXISTS idx_user_progress_user_instrument
  ON public.user_instrument_progress (user_id, instrument_id);

CREATE INDEX IF NOT EXISTS idx_user_progress_instrument_completed
  ON public.user_instrument_progress (instrument_id, is_completed);

CREATE INDEX IF NOT EXISTS idx_user_responses_progress_id
  ON public.user_responses (progress_id);

CREATE INDEX IF NOT EXISTS idx_user_responses_question_id
  ON public.user_responses (question_id);

-- 4. Reflections, Action Plans & Lesson Plan Analyses
CREATE INDEX IF NOT EXISTS idx_user_reflections_user_created
  ON public.user_reflections (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_action_plans_user_created
  ON public.user_action_plans (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lesson_plan_analyses_user_created
  ON public.lesson_plan_analyses (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lesson_plan_analyses_user_updated
  ON public.lesson_plan_analyses (user_id, updated_at DESC);

-- 5. Notifications & Schools
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, is_read)
  WHERE is_read = false;

CREATE INDEX IF NOT EXISTS idx_schools_active_code
  ON public.schools (is_active, code);
