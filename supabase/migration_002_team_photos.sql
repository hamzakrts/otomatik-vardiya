-- Otomatik Vardiya · Fotoğraflı ekip mesajları
-- Supabase SQL Editor'de bir kez çalıştırın (tekrar çalıştırmak güvenlidir).
-- Hiçbir tablo ya da satır silinmez.
--
-- Erişim modeli: fotoğraflar özel (public olmayan) "team-photos" depolama alanında,
-- "<EKİP_KODU>/..." klasörlerinde tutulur. Yükleme ve okuma yalnızca ov_teams'te var
-- olan bir ekip kodunun klasörüne izinlidir; görüntüleme 1 saatlik imzalı bağlantıyla yapılır.
-- NOT: Uygulama Supabase Auth kullanmadığı için anahtarı ve ekip kodunu bilen biri o
-- ekibin fotoğraflarına erişebilir. Kişi bazlı yetki için Supabase Auth gerekir.

-- 1. Mesaja fotoğraf yolu
alter table public.team_messages add column if not exists image_path text;

-- Fotoğraflı mesajda metin boş olabilir; fotoğraf yolu mesajın kendi ekip klasöründe olmalı.
alter table public.team_messages drop constraint if exists team_messages_body_check;
alter table public.team_messages add constraint team_messages_body_check check (
  (image_path is not null and char_length(coalesce(body, '')) <= 2000)
  or char_length(btrim(coalesce(body, ''))) between 1 and 2000
) not valid;

alter table public.team_messages drop constraint if exists team_messages_image_path_check;
alter table public.team_messages add constraint team_messages_image_path_check check (
  image_path is null or image_path like team_code || '/%'
) not valid;

-- 2. Depolama alanı (5 MB, yalnızca resim)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-photos', 'team-photos', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3. Depolama izinleri: yalnızca var olan bir ekip kodunun klasörü
drop policy if exists team_photos_read on storage.objects;
create policy team_photos_read on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'team-photos'
    and (storage.foldername(name))[1] in (select code from public.ov_teams)
  );

drop policy if exists team_photos_upload on storage.objects;
create policy team_photos_upload on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'team-photos'
    and (storage.foldername(name))[1] in (select code from public.ov_teams)
  );

-- Kontrol
select
  (select count(*) from storage.buckets where id = 'team-photos') as bucket_ready,
  (select count(*) from pg_policies where schemaname = 'storage' and policyname in ('team_photos_read', 'team_photos_upload')) as policies_ready,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'team_messages' and column_name = 'image_path') as image_column_ready;
