-- Run this in the Supabase SQL Editor if the server receives permission
-- errors while reading or writing admin-managed user data.

grant usage on schema public to service_role;

grant select, insert, update, delete on table public.profiles to service_role;
grant select, insert, update, delete on table public.profile_roles to service_role;
grant select, insert, update, delete on table public.roles to service_role;
grant select, insert, update, delete on table public.schools to service_role;
grant select, insert, update, delete on table public.positions to service_role;

grant usage, select on all sequences in schema public to service_role;

alter default privileges in schema public
grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
grant usage, select on sequences to service_role;

insert into public.roles (code, name, description)
select 'STAFF', 'Tenaga Kependidikan', 'Mengisi instrumen dan melihat hasil pengembangan pribadi.'
where not exists (select 1 from public.roles where code = 'STAFF');

insert into public.roles (code, name, description)
select 'STUDENT', 'Siswa', 'Mengisi instrumen dan melihat hasil pribadi.'
where not exists (select 1 from public.roles where code = 'STUDENT');

update public.roles set name = 'Admin' where code = 'SUPER_ADMIN';
update public.roles set name = 'Guru' where code = 'TEACHER';
update public.roles set name = 'Tenaga Kependidikan' where code = 'STAFF';

update public.positions
set name = 'Tenaga Kependidikan'
where name = 'Tenaga Pendidikan';

insert into public.positions (name, category, is_active)
select 'Admin', 'LEADERSHIP', true
where not exists (select 1 from public.positions where name = 'Admin');

insert into public.positions (name, category, is_active)
select 'Tenaga Kependidikan', 'EDUCATION_STAFF', true
where not exists (select 1 from public.positions where name = 'Tenaga Kependidikan');
