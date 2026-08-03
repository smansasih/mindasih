-- Modul Asesmen / Instrumen MINDASIH
-- Jalankan file ini di Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.assessment_instruments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text,
  instructions text,
  target_roles text[] not null default array[]::text[],
  scale_min integer not null default 1,
  scale_max integer not null default 5,
  scale_min_label text,
  scale_max_label text,
  scale_options jsonb not null default '[]'::jsonb,
  estimated_minutes integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.assessment_instruments
add column if not exists scale_options jsonb not null default '[]'::jsonb;

create table if not exists public.assessment_dimensions (
  id uuid primary key default gen_random_uuid(),
  instrument_id uuid not null references public.assessment_instruments(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (instrument_id, code)
);

create table if not exists public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  instrument_id uuid not null references public.assessment_instruments(id) on delete cascade,
  dimension_id uuid not null references public.assessment_dimensions(id) on delete cascade,
  code text not null,
  prompt text not null,
  sort_order integer not null default 0,
  is_reverse boolean not null default false,
  created_at timestamptz not null default now(),
  unique (instrument_id, code)
);

create table if not exists public.assessment_responses (
  id uuid primary key default gen_random_uuid(),
  instrument_id uuid not null references public.assessment_instruments(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (instrument_id, profile_id)
);

create table if not exists public.assessment_answers (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.assessment_responses(id) on delete cascade,
  question_id uuid not null references public.assessment_questions(id) on delete cascade,
  score integer not null check (score between 1 and 5),
  created_at timestamptz not null default now(),
  unique (response_id, question_id)
);

create table if not exists public.assessment_interventions (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.assessment_responses(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by_profile_id uuid references public.profiles(id) on delete set null,
  category_code text not null check (category_code in ('GF', 'FG', 'F')),
  stage text not null default 'supervision' check (stage in ('supervision', 'coaching', 'follow_up', 'completed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  supervision_notes text,
  coaching_notes text,
  follow_up_plan text,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (response_id)
);

create index if not exists assessment_dimensions_instrument_idx
  on public.assessment_dimensions(instrument_id, sort_order);

create index if not exists assessment_questions_instrument_idx
  on public.assessment_questions(instrument_id, sort_order);

create index if not exists assessment_questions_dimension_idx
  on public.assessment_questions(dimension_id, sort_order);

create index if not exists assessment_responses_profile_idx
  on public.assessment_responses(profile_id, instrument_id);

create index if not exists assessment_interventions_profile_idx
  on public.assessment_interventions(profile_id, stage);

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.assessment_instruments to service_role;
grant select, insert, update, delete on table public.assessment_dimensions to service_role;
grant select, insert, update, delete on table public.assessment_questions to service_role;
grant select, insert, update, delete on table public.assessment_responses to service_role;
grant select, insert, update, delete on table public.assessment_answers to service_role;
grant select, insert, update, delete on table public.assessment_interventions to service_role;

-- Nonaktifkan seed generik lama jika pernah dijalankan.
update public.assessment_instruments
set is_active = false
where code = 'MINDSET_GTK_V1';

insert into public.assessment_instruments (
  code,
  title,
  description,
  instructions,
  target_roles,
  scale_min,
  scale_max,
  scale_min_label,
  scale_max_label,
  scale_options,
  estimated_minutes,
  is_active
)
values
(
  'MINDSET_10',
  'Pemetaan Profil Pola Pikir - 10 Soal',
  'Paket cepat untuk memetakan kecenderungan pola pikir tetap, campuran, atau bertumbuh.',
  'Pilih Setuju atau Tidak Setuju sesuai kondisi diri saat ini.',
  array['TEACHER', 'STAFF'],
  1,
  2,
  'Tidak Setuju',
  'Setuju',
  '[{"value":2,"label":"Setuju"},{"value":1,"label":"Tidak Setuju"}]'::jsonb,
  5,
  true
),
(
  'MINDSET_20',
  'Pemetaan Profil Pola Pikir - 20 Soal',
  'Paket lengkap untuk memetakan profil pola pikir dengan empat pilihan respons.',
  'Pilih respons yang paling menggambarkan kondisi diri saat ini.',
  array['TEACHER', 'STAFF'],
  1,
  4,
  'Sangat Tidak Setuju',
  'Sangat Setuju',
  '[{"value":4,"label":"Sangat Setuju"},{"value":3,"label":"Setuju"},{"value":2,"label":"Tidak Setuju"},{"value":1,"label":"Sangat Tidak Setuju"}]'::jsonb,
  10,
  true
),
(
  'MINDSET_ALT_8',
  'Pemetaan Profil Pola Pikir - Alternatif 8 Soal',
  'Paket alternatif ringkas untuk pemetaan awal atau akhir pola pikir.',
  'Pilih Setuju atau Tidak Setuju sesuai sesi pengukuran yang sedang dilakukan.',
  array['TEACHER', 'STAFF'],
  1,
  2,
  'Tidak Setuju',
  'Setuju',
  '[{"value":2,"label":"Setuju"},{"value":1,"label":"Tidak Setuju"}]'::jsonb,
  4,
  true
)
on conflict (code) do update
set
  title = excluded.title,
  description = excluded.description,
  instructions = excluded.instructions,
  target_roles = excluded.target_roles,
  scale_min = excluded.scale_min,
  scale_max = excluded.scale_max,
  scale_min_label = excluded.scale_min_label,
  scale_max_label = excluded.scale_max_label,
  scale_options = excluded.scale_options,
  estimated_minutes = excluded.estimated_minutes,
  is_active = excluded.is_active,
  updated_at = now();

with instruments as (
  select id, code
  from public.assessment_instruments
  where code in ('MINDSET_10', 'MINDSET_20', 'MINDSET_ALT_8')
)
insert into public.assessment_dimensions (
  instrument_id,
  code,
  name,
  description,
  sort_order
)
select id, 'MINDSET_PROFILE', 'Profil Pola Pikir', 'Kecenderungan pola pikir tetap, campuran, atau bertumbuh.', 1
from instruments
on conflict (instrument_id, code) do update
set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

with instrument as (
  select id from public.assessment_instruments where code = 'MINDSET_10'
),
dimension as (
  select id from public.assessment_dimensions
  where instrument_id = (select id from instrument)
  and code = 'MINDSET_PROFILE'
),
items(code, prompt, sort_order, is_reverse) as (
  values
    ('M10_01', 'Saya memiliki kelemahan dalam melakukan beberapa hal.', 1, true),
    ('M10_02', 'Tidak masalah bila saya gagal sebab itu kesempatan untuk belajar.', 2, false),
    ('M10_03', 'Jika orang lain melakukan sesuatu yang lebih baik daripada saya, itu akan menyebabkan saya merasa rendah diri.', 3, true),
    ('M10_04', 'Saya suka mencoba hal-hal yang baru meskipun hal ini memiliki resiko.', 4, false),
    ('M10_05', 'Saya merasa sukses pada saat mampu menunjukkan kepada orang lain bahwa saya mahir dalam suatu bidang.', 5, true),
    ('M10_06', 'Ketika orang lain sukses, saya merasa terinspirasi dan ingin melakukan hal yang sama.', 6, false),
    ('M10_07', 'Saya senang saat mampu melakukan sesuatu yang tidak bisa dilakukan orang lain.', 7, true),
    ('M10_08', 'Tingkat kecerdasan bisa diubah lewat belajar dan berlatih.', 8, false),
    ('M10_09', 'Menurut pendapat saya, manusia dilahirkan dengan tingkat kecerdasan tertentu yang tidak bisa diubah lagi.', 9, true),
    ('M10_10', 'Kesulitan membuat saya ingin berusaha lebih keras lagi.', 10, false)
)
insert into public.assessment_questions (
  instrument_id,
  dimension_id,
  code,
  prompt,
  sort_order,
  is_reverse
)
select (select id from instrument), (select id from dimension), code, prompt, sort_order, is_reverse
from items
on conflict (instrument_id, code) do update
set
  dimension_id = excluded.dimension_id,
  prompt = excluded.prompt,
  sort_order = excluded.sort_order,
  is_reverse = excluded.is_reverse;

with instrument as (
  select id from public.assessment_instruments where code = 'MINDSET_20'
),
dimension as (
  select id from public.assessment_dimensions
  where instrument_id = (select id from instrument)
  and code = 'MINDSET_PROFILE'
),
items(code, prompt, sort_order, is_reverse) as (
  values
    ('M20_01', 'Kemampuan Anda adalah sesuatu yang sangat mendasar yang tidak banyak dapat Anda ubah lagi.', 1, true),
    ('M20_02', 'Tidak peduli seberapapun tingkat kemampuan Anda saat ini, Anda bisa mengubahnya walaupun sedikit.', 2, false),
    ('M20_03', 'Anda akan selalu dapat mengubah kemampuan Anda.', 3, false),
    ('M20_04', 'Anda adalah seseorang yang unik, tidak banyak yang dapat dilakukan untuk mengubahnya.', 4, true),
    ('M20_05', 'Anda akan selalu dapat mengubah diri Anda sendiri.', 5, false),
    ('M20_06', 'Kemampuan dalam bidang seni dan musik dapat dipelajari oleh siapapun.', 6, false),
    ('M20_07', 'Hanya sedikit orang yang benar-benar mahir dalam olahraga, Anda harus membawa bakat ini sejak lahir.', 7, true),
    ('M20_08', 'Matematika lebih mudah dipelajari oleh pria atau seseorang yang berada dalam lingkungan yang menyukainya.', 8, true),
    ('M20_09', 'Makin keras Anda mengerjakan sesuatu makin mahir Anda dalam hal ini.', 9, false),
    ('M20_10', 'Tidak peduli tipe apapun Anda saat ini, Anda akan selalu dapat mengubahnya.', 10, false),
    ('M20_11', 'Mencoba sesuatu yang baru akan sangat menyulitkan Anda sehingga Anda ingin menghindarinya.', 11, true),
    ('M20_12', 'Sebagian orang baik dan pintar, sebagian lagi tidak. Tidak banyak yang dapat berubah.', 12, true),
    ('M20_13', 'Saya sangat menghargai kritik dan saran dari siapapun juga terkait dengan kinerja saya saat ini.', 13, false),
    ('M20_14', 'Saya kurang senang bila ada kritik dan saran dari orang lain.', 14, true),
    ('M20_15', 'Semua orang yang tanpa cacat-otak atau cacat-lahir memiliki kemampuan yang sama dalam belajar.', 15, false),
    ('M20_16', 'Anda bisa mempelajari sesuatu yang baru, tapi Anda tidak bisa mengubah kemampuan Anda.', 16, true),
    ('M20_17', 'Anda dapat melakukan sesuatu secara berbeda, tapi sebenarnya Anda tetap tidak dapat mengubah kemampuan Anda.', 17, true),
    ('M20_18', 'Semua orang pada dasarnya baik, tapi kadang-kadang membuat keputusan yang salah.', 18, false),
    ('M20_19', 'Alasan terpenting mengapa Anda melakukan pekerjaan Anda adalah keinginan untuk mempelajari sesuatu yang baru.', 19, false),
    ('M20_20', 'Orang yang benar-benar cerdas, tidak perlu bekerja keras.', 20, true)
)
insert into public.assessment_questions (
  instrument_id,
  dimension_id,
  code,
  prompt,
  sort_order,
  is_reverse
)
select (select id from instrument), (select id from dimension), code, prompt, sort_order, is_reverse
from items
on conflict (instrument_id, code) do update
set
  dimension_id = excluded.dimension_id,
  prompt = excluded.prompt,
  sort_order = excluded.sort_order,
  is_reverse = excluded.is_reverse;

with instrument as (
  select id from public.assessment_instruments where code = 'MINDSET_ALT_8'
),
dimension as (
  select id from public.assessment_dimensions
  where instrument_id = (select id from instrument)
  and code = 'MINDSET_PROFILE'
),
items(code, prompt, sort_order, is_reverse) as (
  values
    ('M8_01', 'Tidak peduli seberapa cerdas saya, saya dapat mengubahnya.', 1, false),
    ('M8_02', 'Saya dapat belajar hal baru, tetapi tidak mampu mengubah tingkat kecerdasan Saya.', 2, true),
    ('M8_03', 'Saya menyukai pekerjaan ketika pekerjaan itu membuat saya berpikir keras.', 3, false),
    ('M8_04', 'Saya sangat menyukai pekerjaan ketika saya dapat menyelesaikannya dengan baik tanpa banyak kendali.', 4, true),
    ('M8_05', 'Saya suka pekerjaan yang membuat saya belajar dari hal tersebut, meskipun saya banyak melakukan kesalahan.', 5, false),
    ('M8_06', 'Saya sangat menyukai pekerjaan dimana saya dapat menyelesaikannya secara sempurna tanpa kesalahan.', 6, true),
    ('M8_07', 'Ketika sesuatu itu berat, maka akan mendorong keinginan saya berusaha lebih keras, bukan malah sebaliknya.', 7, false),
    ('M8_08', 'Ketika saya bekerja keras, artinya saya tidak cukup cerdas.', 8, true)
)
insert into public.assessment_questions (
  instrument_id,
  dimension_id,
  code,
  prompt,
  sort_order,
  is_reverse
)
select (select id from instrument), (select id from dimension), code, prompt, sort_order, is_reverse
from items
on conflict (instrument_id, code) do update
set
  dimension_id = excluded.dimension_id,
  prompt = excluded.prompt,
  sort_order = excluded.sort_order,
  is_reverse = excluded.is_reverse;
