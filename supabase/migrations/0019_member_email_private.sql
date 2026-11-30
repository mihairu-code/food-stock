-- Почту аккаунта видит только сам человек (аудит безопасности, находка 6; меняет решение 0005).
--
-- Раньше почта аккаунта Google лежала в строке участника, и её видел каждый в доме — в том
-- числе тот, кто вступил по пересланной в общий чат ссылке. Теперь в базе почты участников
-- нет совсем: свою человек и так знает из своего входа, а другим в списке участников видны
-- имя, фото и устройство.
--
-- Столбец account_email остаётся пустым, а не удаляется: прежние версии приложения его
-- запрашивают, и без столбца у них сломался бы список участников. Его можно удалить, когда
-- прежние версии уйдут. Запись в него (sync_profile, слияние аккаунтов) гасит триггер.

create function private.forget_member_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.account_email := null;
  return new;
end;
$$;

revoke all on function private.forget_member_email() from public, anon, authenticated;

create trigger household_members_no_email
  before insert or update of account_email on public.household_members
  for each row execute function private.forget_member_email();

update public.household_members set account_email = null where account_email is not null;
