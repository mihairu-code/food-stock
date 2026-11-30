-- Ночная уборка просроченного (аудит безопасности, находка 15).
--
-- Билет слияния живёт сутки, ссылка-приглашение — неделю. Раньше просроченные удалялись,
-- только когда тот же человек брал новый билет или владелец создавал новую ссылку: билеты
-- и ссылки тех, кто так и не вернулся, лежали в базе всегда. Вреда от них нет (хранится
-- только отпечаток токена, а проверка смотрит на срок), это уборка.
--
-- Миграция только добавляет.

create function private.forget_expired()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.merge_tickets where expires_at <= now();
  delete from public.household_invites where expires_at <= now();
end;
$$;

revoke all on function private.forget_expired() from public, anon, authenticated;

-- Каждый день в 04:17 UTC, через час после удаления заброшенных анонимных (0011).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    perform cron.schedule('forget-expired', '17 4 * * *', 'select private.forget_expired()');
  end if;
end;
$$;
