-- Skrip untuk membuat Storage Bucket 'public_assets' di Supabase
-- Gunakan skrip ini di SQL Editor Supabase Anda

-- 1. Buat bucket baru (jika belum ada) dan set menjadi publik
insert into storage.buckets (id, name, public) 
values ('public_assets', 'public_assets', true)
on conflict (id) do update set public = true;

-- 2. Hapus policy lama agar tidak terjadi bentrok jika dijalankan ulang
drop policy if exists "Enable public read access for public_assets" on storage.objects;
drop policy if exists "Enable insert for authenticated users on public_assets" on storage.objects;
drop policy if exists "Enable update for authenticated users on public_assets" on storage.objects;
drop policy if exists "Enable delete for authenticated users on public_assets" on storage.objects;

-- 3. Berikan akses BACA ke semua orang (anon dan authenticated)
create policy "Enable public read access for public_assets"
on storage.objects for select
using ( bucket_id = 'public_assets' );

-- 4. Berikan akses UNGGAH (Insert/Update/Delete) hanya kepada pengguna yang sudah login
create policy "Enable insert for authenticated users on public_assets"
on storage.objects for insert
to authenticated
with check ( bucket_id = 'public_assets' );

create policy "Enable update for authenticated users on public_assets"
on storage.objects for update
to authenticated
using ( bucket_id = 'public_assets' );

create policy "Enable delete for authenticated users on public_assets"
on storage.objects for delete
to authenticated
using ( bucket_id = 'public_assets' );
