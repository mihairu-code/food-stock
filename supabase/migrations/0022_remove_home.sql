-- Лишний дом можно убрать, владельцем общего дома — выбрать (решение 0027).
--
-- Раньше от лишнего дома нельзя было избавиться: человек вступал в чужой дом по ссылке или
-- сливал аккаунт с Google, а его собственный дом, где он один, оставался в списке навсегда.
-- «Покинуть дом» последнему участнику не разрешено (0013), а права удалять дом не было ни у кого.
--
-- delete_household — владелец удаляет дом со всеми разделами, продуктами, покупками и ссылками.
-- Это и «Удалить дом» для того, кто в доме один, и «Удалить дом у всех» для владельца общего
-- дома: участники просто теряют этот дом из списка. Для последнего дома человека приложение
-- называет то же действие «Очистить дом»: после удаления оно создаёт ему новый пустой дом, как
-- при первом запуске. Удаление записывает в журнал триггер households_audit (0016):
-- household_deleted с автором-владельцем и member_deleted на каждого участника.
--
-- leave_household получает необязательного наследника: владелец, уходя из общего дома, сам
-- выбирает, кто станет владельцем. Без наследника — как раньше: тот, кто в доме дольше всех
-- (триггер tidy_household, 0018). Предел «не больше 3 своих домов» (0017) на наследника не
-- действует: он ограничивает только создание домов, а уходящего владельца иначе пришлось бы
-- не отпускать. Наследника выбирает только владелец; участник с наследником получает отказ.
--
-- Миграция добавляет функцию и заменяет leave_household(uuid) на leave_household(uuid, uuid):
-- вызов с одним аргументом работает как раньше.

create function public.delete_household(p_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Требуется вход' using errcode = '28000';
  end if;

  -- Удаление и уход другого участника одновременно ждут друг друга, а не мешают.
  perform 1 from public.households where id = p_household_id for update;

  if not exists (
    select 1 from public.household_members
    where household_id = p_household_id and user_id = v_user and role = 'owner'
  ) then
    raise exception 'Удалить дом может только владелец' using errcode = '42501';
  end if;

  delete from public.households where id = p_household_id;
end;
$$;

revoke all on function public.delete_household(uuid) from public, anon;
grant execute on function public.delete_household(uuid) to authenticated;

drop function public.leave_household(uuid);

create function public.leave_household(p_household_id uuid, p_heir uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Требуется вход' using errcode = '28000';
  end if;

  -- Двое последних участников уходят одновременно: без блокировки каждый увидел бы
  -- другого и ушёл, а пустой дом остался бы в базе навсегда.
  perform 1 from public.households where id = p_household_id for update;

  if not exists (
    select 1 from public.household_members
    where household_id = p_household_id and user_id = v_user
  ) then
    raise exception 'Вы не участник этого дома' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.household_members
    where household_id = p_household_id and user_id <> v_user
  ) then
    raise exception 'Последний участник не может покинуть дом' using errcode = 'P0001';
  end if;

  if p_heir is not null then
    if not exists (
      select 1 from public.household_members
      where household_id = p_household_id and user_id = v_user and role = 'owner'
    ) then
      raise exception 'Выбрать наследника может только владелец' using errcode = '42501';
    end if;
    update public.household_members
    set role = 'owner'
    where household_id = p_household_id and user_id = p_heir and user_id <> v_user;
    if not found then
      raise exception 'Наследник — не участник этого дома' using errcode = 'P0001';
    end if;
  end if;

  perform private.leave_home(p_household_id, v_user);
end;
$$;

revoke all on function public.leave_household(uuid, uuid) from public, anon;
grant execute on function public.leave_household(uuid, uuid) to authenticated;
