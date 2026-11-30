-- Удаление аккаунта и всех своих данных (аудит безопасности, находка 5).
--
-- Раньше человек не мог удалить ни аккаунт, ни свои данные: «Покинуть дом» не работает для
-- последнего участника, а аккаунт Google оставался в базе навсегда. Теперь в настройках есть
-- «Удалить аккаунт и данные» — для всех, в том числе без аккаунта.
--
-- Что происходит: человек уходит из всех домов. Дом, где он был последним, удаляется со всеми
-- разделами, продуктами и покупками (приложение заранее перечисляет такие дома и просит
-- подтвердить). Если он был владельцем общего дома, владельцем становится тот, кто в доме
-- дольше всех. Отзывы остаются без автора (0014), строки журнала — с идентификатором (0016).
-- Сам пользователь удаляется из auth.users вместе с сессиями и билетами слияния.
--
-- Заодно закрыта дыра, из-за которой в базе накопились дома без участников: удаление
-- пользователя в дашборде Supabase каскадом убирало его членство, а дом оставался навсегда,
-- и прочитать его не мог никто. Теперь за порядком в доме после ухода участника следит
-- триггер, как бы участник ни ушёл: опустевший дом удаляется, дом без владельца получает
-- нового. private.leave_home теперь только убирает членство.
--
-- Миграция только добавляет и упрощает leave_home: поведение для приложения прежнее.

create function private.tidy_household()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.household_members where household_id = old.household_id) then
    -- Дом удаляют каскадом сам по себе — тогда строки уже нет, и удалять нечего.
    delete from public.households where id = old.household_id;
  elsif not exists (
    select 1 from public.household_members where household_id = old.household_id and role = 'owner'
  ) then
    update public.household_members m
    set role = 'owner'
    where m.household_id = old.household_id
      and m.user_id = (
        select o.user_id from public.household_members o
        where o.household_id = old.household_id
        order by o.created_at, o.user_id
        limit 1
      );
  end if;
  return null;
end;
$$;

revoke all on function private.tidy_household() from public, anon, authenticated;

create trigger household_members_tidy
  after delete on public.household_members
  for each row execute function private.tidy_household();

-- Уход из дома: остальное делает триггер выше.
create or replace function private.leave_home(p_household_id uuid, p_user_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.household_members
  where household_id = p_household_id and user_id = p_user_id;
end;
$$;

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_home uuid;
begin
  if v_user is null then
    raise exception 'Требуется вход' using errcode = '28000';
  end if;

  for v_home in select m.household_id from public.household_members m where m.user_id = v_user loop
    perform private.leave_home(v_home, v_user);
  end loop;

  insert into private.audit_log (event, user_id) values ('account_deleted', v_user);
  delete from auth.users where id = v_user;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Дома, оставшиеся без участников до этой миграции.
delete from public.households h
where not exists (select 1 from public.household_members m where m.household_id = h.id);
