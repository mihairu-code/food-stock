-- Журнал действий с составом домов (аудит безопасности, находка 11).
--
-- Раньше нельзя было узнать, кто кого удалил из дома, кто вступил по ссылке и не крутит ли
-- кто-то «пригласить — вступить — удалить» по кругу. Журнал записывает только факты:
-- что случилось, с каким домом и пользователем и кто это сделал. Имён, почт и названий
-- в нём нет — только идентификаторы и время. Хранится 90 дней, читается в дашборде Supabase
-- (Table Editor, схема private, таблица audit_log). Снаружи его не прочитать никому.
--
-- Как читать строку участника: actor_id = user_id — человек сам (вступил, ушёл, удалил
-- аккаунт); actor_id — владелец дома — удалил участника; actor_id пустой — сама база
-- (ночная уборка, удаление в дашборде). member_moved — слияние с аккаунтом Google:
-- строка участника перешла от анонимного пользователя к аккаунту.
--
-- Внешних ключей нет намеренно: запись переживает удалённый дом и пользователя.
--
-- Миграция только добавляет.

create table private.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  event text not null check (event in (
    'member_added', 'member_deleted', 'member_moved', 'household_deleted',
    'invite_created', 'account_deleted'
  )),
  household_id uuid,
  user_id uuid,
  actor_id uuid default auth.uid()
);

alter table private.audit_log enable row level security;
create index audit_log_at_idx on private.audit_log (at);

create function private.audit_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into private.audit_log (event, household_id, user_id) values ('member_added', new.household_id, new.user_id);
  elsif tg_op = 'DELETE' then
    insert into private.audit_log (event, household_id, user_id) values ('member_deleted', old.household_id, old.user_id);
  elsif new.user_id is distinct from old.user_id then
    insert into private.audit_log (event, household_id, user_id) values ('member_moved', new.household_id, new.user_id);
  end if;
  return null;
end;
$$;

create function private.audit_households()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.audit_log (event, household_id) values ('household_deleted', old.id);
  return null;
end;
$$;

create function private.audit_invites()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.audit_log (event, household_id) values ('invite_created', new.household_id);
  return null;
end;
$$;

revoke all on function private.audit_members(), private.audit_households(), private.audit_invites()
  from public, anon, authenticated;

create trigger household_members_audit
  after insert or delete or update of user_id on public.household_members
  for each row execute function private.audit_members();

create trigger households_audit
  after delete on public.households
  for each row execute function private.audit_households();

create trigger household_invites_audit
  after insert on public.household_invites
  for each row execute function private.audit_invites();

-- Ночная уборка (0015) заодно забывает записи старше 90 дней.
create or replace function private.forget_expired()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.merge_tickets where expires_at <= now();
  delete from public.household_invites where expires_at <= now();
  delete from private.audit_log where at < now() - interval '90 days';
end;
$$;
