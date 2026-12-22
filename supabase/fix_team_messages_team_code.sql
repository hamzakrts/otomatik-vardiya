-- team_messages.team_code düzeltmesi
-- Supabase SQL Editor'de bir kez çalıştırın (tekrar çalıştırmak güvenlidir).
--
-- Sorun: team_messages tablosunda zorunlu bir team_code sütunu var ve
-- team_messages_team_code_fkey bu sütunu uygulamanın KULLANMADIĞI eski bir ekip
-- tablosuna bağlıyor. Uygulama ekipleri ov_teams'te tuttuğu için, team_code
-- gönderilse bile kayıt reddediliyordu.
--
-- Çözüm: team_code'u ov_teams.code'a bağla. Hiçbir tablo, satır ya da sütun
-- silinmez; yalnızca eski yabancı anahtar kısıtı kaldırılıp yenisi eklenir.

alter table public.team_messages add column if not exists team_code text;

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

-- Kontrol: aşağıdaki sorgu "ov_teams" döndürmeli.
select confrelid::regclass as team_code_references
from pg_constraint
where conname = 'team_messages_team_code_fkey' and conrelid = 'public.team_messages'::regclass;
