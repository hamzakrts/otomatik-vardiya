-- Otomatik Vardiya · Supabase şeması
-- Supabase panelinde SQL Editor'e yapıştırıp çalıştırın. Tekrar çalıştırmak güvenlidir.
--
-- Bu betik var olan tabloları SİLMEZ ve var olan sütunları DEĞİŞTİRMEZ. Tablo zaten
-- varsa (örneğin daha önce oluşturulmuş team_messages), uygulamanın ihtiyaç duyduğu
-- eksik sütunlar eklenir. Uyumsuz bir durum görülürse NOTICE/WARNING mesajı yazılır;
-- sonuç sekmesindeki mesajları kontrol edin.
--
-- GÜVENLİK NOTU: Uygulama Supabase Auth kullanmıyor; tüm istekler anon anahtarla
-- gelir. Bu yüzden aşağıdaki politikalar anon rolüne ekip, üye, talep ve mesaj
-- tablolarında tam erişim verir. Şifre özetleri doğrudan okunamaz (yalnızca
-- ov_login fonksiyonu karşılaştırır), ama anon anahtarı bilen biri ekip verisini
-- okuyup değiştirebilir. Gerçek kullanıma geçmeden önce Supabase Auth + kullanıcıya
-- bağlı RLS politikalarına geçilmelidir.

create extension if not exists pgcrypto;

-- =========================================================================
-- 1. Tablolar (yoksa oluşturulur)
-- =========================================================================

create table if not exists public.ov_users (
  id text primary key
);

create table if not exists public.ov_teams (
  id text primary key
);

create table if not exists public.ov_members (
  id text primary key
);

create table if not exists public.ov_requests (
  id text primary key
);

create table if not exists public.team_messages (
  id uuid primary key default gen_random_uuid()
);

-- =========================================================================
-- 2. Sütunlar (eksik olanlar eklenir, var olanlara dokunulmaz)
-- =========================================================================

-- Kullanıcı hesapları
alter table public.ov_users add column if not exists name          text;
alter table public.ov_users add column if not exists username      text;  -- küçük harfe çevrilmiş
alter table public.ov_users add column if not exists password_hash text;  -- SHA-256(ov:username:şifre)
alter table public.ov_users add column if not exists role          text;
alter table public.ov_users add column if not exists team_id       text;
alter table public.ov_users add column if not exists member_id     text;
alter table public.ov_users add column if not exists created_at    timestamptz not null default now();

-- Ekipler: kurallar, çizelgeler ve diğer ayarlar data içinde
alter table public.ov_teams add column if not exists code       text;
alter table public.ov_teams add column if not exists name       text;
alter table public.ov_teams add column if not exists manager_id text;
alter table public.ov_teams add column if not exists data       jsonb not null default '{}'::jsonb;
alter table public.ov_teams add column if not exists updated_at timestamptz not null default now();

-- Ekip üyeleri (çizelge satırları)
alter table public.ov_members add column if not exists team_id    text;
alter table public.ov_members add column if not exists position   integer not null default 0;
alter table public.ov_members add column if not exists data       jsonb not null default '{}'::jsonb;
alter table public.ov_members add column if not exists updated_at timestamptz not null default now();

-- Vardiya / izin talepleri
alter table public.ov_requests add column if not exists team_id    text;
alter table public.ov_requests add column if not exists created_at timestamptz not null default now();
alter table public.ov_requests add column if not exists data       jsonb not null default '{}'::jsonb;

-- Ekip içi mesajlar
alter table public.team_messages add column if not exists team_id        text;
alter table public.team_messages add column if not exists sender_user_id text;
alter table public.team_messages add column if not exists sender_name    text;
alter table public.team_messages add column if not exists body           text;
alter table public.team_messages add column if not exists team_code      text;  -- ekip oturum kodu (ov_teams.code)
alter table public.team_messages add column if not exists created_at     timestamptz not null default now();

-- =========================================================================
-- 3. Kısıtlar ve indeksler (yalnızca yoksa ve veri uygunsa eklenir)
-- =========================================================================

-- Boş değer yoksa NOT NULL eklenir; dolu tablolarda boş değer varsa uyarı verilip atlanır.
do $$
declare
  t text;
  c text;
  has_nulls boolean;
  pairs text[][] := array[
    ['ov_users', 'name'], ['ov_users', 'username'], ['ov_users', 'password_hash'], ['ov_users', 'role'],
    ['ov_teams', 'code'], ['ov_teams', 'name'], ['ov_teams', 'manager_id'],
    ['ov_members', 'team_id'], ['ov_requests', 'team_id'],
    ['team_messages', 'team_id'], ['team_messages', 'sender_user_id'],
    ['team_messages', 'sender_name'], ['team_messages', 'body']
  ];
  i int;
begin
  for i in 1 .. array_length(pairs, 1) loop
    t := pairs[i][1];
    c := pairs[i][2];
    execute format('select exists (select 1 from public.%I where %I is null)', t, c) into has_nulls;
    if has_nulls then
      raise warning '%.% sütununda boş değerler var; NOT NULL eklenmedi.', t, c;
    else
      execute format('alter table public.%I alter column %I set not null', t, c);
    end if;
  end loop;
end $$;

do $$
begin
  -- Benzersizlik
  if not exists (select 1 from pg_constraint where conname = 'ov_users_username_key') then
    alter table public.ov_users add constraint ov_users_username_key unique (username);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ov_teams_code_key') then
    alter table public.ov_teams add constraint ov_teams_code_key unique (code);
  end if;

  -- Değer kontrolleri (NOT VALID: eski satırlar kontrol edilmez, yenileri edilir)
  if not exists (select 1 from pg_constraint where conname = 'ov_users_role_check') then
    alter table public.ov_users add constraint ov_users_role_check
      check (role in ('manager', 'employee')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ov_teams_code_check') then
    alter table public.ov_teams add constraint ov_teams_code_check
      check (code = upper(btrim(code)) and code <> '') not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'team_messages_body_check') then
    alter table public.team_messages add constraint team_messages_body_check
      check (char_length(btrim(body)) between 1 and 2000) not valid;
  end if;
end $$;

-- Yabancı anahtarlar: team_id sütunu ov_teams.id ile aynı türdeyse eklenir.
do $$
declare
  t text;
  col_type text;
  team_id_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into team_id_type
  from pg_attribute a
  where a.attrelid = 'public.ov_teams'::regclass and a.attname = 'id' and not a.attisdropped;

  foreach t in array array['ov_members', 'ov_requests', 'team_messages'] loop
    select format_type(a.atttypid, a.atttypmod) into col_type
    from pg_attribute a
    where a.attrelid = format('public.%I', t)::regclass and a.attname = 'team_id' and not a.attisdropped;

    if exists (select 1 from pg_constraint where conname = t || '_team_id_fkey') then
      continue;
    elsif col_type is distinct from team_id_type then
      raise warning '%.team_id türü (%) ov_teams.id türüyle (%) aynı değil; yabancı anahtar eklenmedi.',
        t, col_type, team_id_type;
    else
      execute format(
        'alter table public.%I add constraint %I foreign key (team_id) references public.ov_teams (id) on delete cascade not valid',
        t, t || '_team_id_fkey');
    end if;
  end loop;
end $$;

-- team_messages.team_code -> ov_teams.code (eski bir tabloya bağlıysa yeniden bağlanır)
do $$
declare
  target regclass;
begin
  select confrelid::regclass into target
  from pg_constraint
  where conname = 'team_messages_team_code_fkey' and conrelid = 'public.team_messages'::regclass;

  if target is not null and target <> 'public.ov_teams'::regclass then
    raise notice 'team_messages_team_code_fkey % tablosuna bağlıydı; kaldırılıyor.', target;
    alter table public.team_messages drop constraint team_messages_team_code_fkey;
    target := null;
  end if;

  if target is null then
    -- NOT VALID: var olan eski satırlar kontrol edilmez, yeni mesajlar edilir.
    alter table public.team_messages
      add constraint team_messages_team_code_fkey
      foreign key (team_code) references public.ov_teams (code)
      on update cascade on delete cascade
      not valid;
  end if;
end $$;

create index if not exists ov_teams_manager_idx    on public.ov_teams (manager_id);
create index if not exists ov_members_team_idx     on public.ov_members (team_id, position);
create index if not exists ov_requests_team_idx    on public.ov_requests (team_id, created_at desc);
create index if not exists team_messages_team_idx  on public.team_messages (team_id, created_at desc);

-- team_messages'ta uygulamanın doldurmadığı zorunlu sütun kaldıysa uyar (mesaj gönderimi başarısız olur).
do $$
declare
  r record;
begin
  for r in
    select column_name
    from information_schema.columns
    where table_schema = 'public' and table_name = 'team_messages'
      and is_nullable = 'NO' and column_default is null
      and column_name not in ('id', 'team_id', 'sender_user_id', 'sender_name', 'body', 'created_at')
  loop
    raise warning 'team_messages.% zorunlu ve varsayılanı yok; uygulama bu sütunu doldurmaz, mesaj gönderimi başarısız olur.',
      r.column_name;
  end loop;

  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'team_messages' and column_name = 'id')
     not in ('uuid', 'text', 'bigint', 'integer')
     or not exists (select 1 from information_schema.columns
                    where table_schema = 'public' and table_name = 'team_messages'
                      and column_name = 'id' and (column_default is not null or is_identity = 'YES')) then
    raise warning 'team_messages.id için otomatik değer yok; uygulama id göndermez.';
  end if;
end $$;

-- =========================================================================
-- 4. updated_at tetikleyicisi
-- =========================================================================

create or replace function public.ov_touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists ov_teams_touch on public.ov_teams;
create trigger ov_teams_touch before update on public.ov_teams
  for each row execute function public.ov_touch_updated_at();
drop trigger if exists ov_members_touch on public.ov_members;
create trigger ov_members_touch before update on public.ov_members
  for each row execute function public.ov_touch_updated_at();

-- =========================================================================
-- 5. Giriş fonksiyonu: şifre özetini sunucuda karşılaştırır
-- =========================================================================

drop function if exists public.ov_login(text, text);
create function public.ov_login(p_username text, p_password_hash text)
returns table (id text, name text, username text, role text, team_id text, member_id text)
language sql security definer set search_path = public as $$
  select u.id::text, u.name, u.username, u.role, u.team_id::text, u.member_id::text
  from public.ov_users u
  where u.username = lower(btrim(p_username)) and u.password_hash = p_password_hash
  limit 1;
$$;
revoke all on function public.ov_login(text, text) from public;
grant execute on function public.ov_login(text, text) to anon, authenticated;

-- =========================================================================
-- 6. RLS, politikalar ve yetkiler
-- =========================================================================

alter table public.ov_users      enable row level security;
alter table public.ov_teams      enable row level security;
alter table public.ov_members    enable row level security;
alter table public.ov_requests   enable row level security;
alter table public.team_messages enable row level security;

drop policy if exists ov_users_rw on public.ov_users;
create policy ov_users_rw on public.ov_users
  for all to anon, authenticated using (true) with check (true);

drop policy if exists ov_teams_rw on public.ov_teams;
create policy ov_teams_rw on public.ov_teams
  for all to anon, authenticated using (true) with check (true);

drop policy if exists ov_members_rw on public.ov_members;
create policy ov_members_rw on public.ov_members
  for all to anon, authenticated using (true) with check (true);

drop policy if exists ov_requests_rw on public.ov_requests;
create policy ov_requests_rw on public.ov_requests
  for all to anon, authenticated using (true) with check (true);

drop policy if exists team_messages_read on public.team_messages;
create policy team_messages_read on public.team_messages
  for select to anon, authenticated using (true);

drop policy if exists team_messages_send on public.team_messages;
create policy team_messages_send on public.team_messages
  for insert to anon, authenticated with check (true);

-- team_messages üzerinde başka (RESTRICTIVE) politika varsa anon erişimini engelleyebilir.
do $$
declare
  r record;
begin
  for r in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'team_messages' and permissive = 'RESTRICTIVE'
  loop
    raise warning 'team_messages üzerinde kısıtlayıcı politika var: %. Anon okuma/yazma engellenebilir.', r.policyname;
  end loop;
end $$;

-- password_hash sütunu anon tarafından okunamasın
revoke all on public.ov_users from anon, authenticated;
grant select (id, name, username, role, team_id, member_id) on public.ov_users to anon, authenticated;
grant insert (id, name, username, password_hash, role, team_id, member_id) on public.ov_users to anon, authenticated;
grant update (team_id) on public.ov_users to anon, authenticated;

grant select, insert, update, delete on public.ov_teams, public.ov_members, public.ov_requests to anon, authenticated;
grant select, insert on public.team_messages to anon, authenticated;

-- =========================================================================
-- 7. Gerçek zamanlı güncellemeler
-- =========================================================================

do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise warning 'supabase_realtime yayını bulunamadı; canlı güncellemeler çalışmaz.';
    return;
  end if;
  foreach t in array array['ov_teams', 'ov_members', 'ov_requests', 'team_messages'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- =========================================================================
-- 8. Fotoğraflı ekip mesajları (migration_002_team_photos.sql ile aynı)
-- =========================================================================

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
