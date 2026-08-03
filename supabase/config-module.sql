-- Modul Konfigurasi Sistem MINDASIH
-- Jalankan file ini di Supabase SQL Editor.

create table if not exists public.app_config (
  id integer primary key check (id = 1),
  school_name text not null default 'SMANSASIH',
  academic_year text not null default '2026/2027',
  active_semester text not null default 'GANJIL' check (active_semester in ('GANJIL', 'GENAP')),
  maintenance_mode boolean not null default false,
  app_logo_url text,
  school_logo_url text,
  theme_color text default '#3b82f6',
  hero_bg_url text,
  login_bg_url text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

-- Mengamankan agar hanya ada satu baris (id = 1)
insert into public.app_config (id, school_name, academic_year, active_semester, maintenance_mode)
values (1, 'SMANSASIH', '2026/2027', 'GANJIL', false)
on conflict (id) do nothing;

-- Memberikan izin akses database dasar ke role API Supabase
grant select, update on public.app_config to authenticated;
grant select on public.app_config to anon;
grant all on public.app_config to service_role;

-- RLS (Row Level Security)
alter table public.app_config enable row level security;

-- Drop policy lama jika file ini dijalankan ulang
drop policy if exists "Enable read access for authenticated users on app_config" on public.app_config;
drop policy if exists "Enable read access for anon users on app_config" on public.app_config;
drop policy if exists "Enable update for Super Admin on app_config" on public.app_config;

-- Semua pengguna yang sudah login bisa membaca konfigurasi
create policy "Enable read access for authenticated users on app_config"
on public.app_config
for select
to authenticated
using (true);

-- Pengguna yang BELUM login (publik) bisa membaca konfigurasi untuk halaman Login
create policy "Enable read access for anon users on app_config"
on public.app_config
for select
to anon
using (true);

-- Hanya Super Admin yang boleh mengubah konfigurasi
create policy "Enable update for Super Admin on app_config"
on public.app_config
for update
to authenticated
using (
  exists (
    select 1 from public.profile_roles pr
    join public.roles r on pr.role_id = r.id
    join public.profiles p on pr.profile_id = p.id
    where p.user_id = auth.uid() and r.code = 'SUPER_ADMIN'
  )
)
with check (
  exists (
    select 1 from public.profile_roles pr
    join public.roles r on pr.role_id = r.id
    join public.profiles p on pr.profile_id = p.id
    where p.user_id = auth.uid() and r.code = 'SUPER_ADMIN'
  )
);

-- Trigger untuk memperbarui updated_at otomatis saat disave
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_app_config_updated_at on public.app_config;
create trigger set_app_config_updated_at
before update on public.app_config
for each row
execute function public.handle_updated_at();
