-- Порядок домов в меню и предел на число домов (задача 15, декабрь 2026).
--
-- Порядок. Человек переставляет дома в меню из аватарки перетаскиванием. Порядок свой у
-- каждого участника и общий для всех его устройств, поэтому живёт в его строке
-- household_members. Пустой порядок (null) — дом стоит после упорядоченных, по времени
-- вступления: так новый дом встаёт в конец. Переставляет человек только свои строки.
--
-- Предел. Своих домов по-прежнему не больше 3 (0017), а всего — вместе с чужими — не
-- больше 5. Вступить по ссылке шестым домом нельзя, создать свой при пяти — тоже. Ошибка —
-- LM429 с подсказкой «memberships:5», по ней приложение пишет понятный тост. Слияние с
-- аккаунтом Google (0004) предел не проверяет: человек сам выбирает, какие дома оставить.

alter table public.household_members add column sort_order integer;

create function public.reorder_households(p_household_ids uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.household_members m
  set sort_order = t.place
  from unnest(p_household_ids) with ordinality as t (id, place)
  where m.household_id = t.id
    and m.user_id = (select auth.uid())
    and m.sort_order is distinct from t.place;
$$;

revoke all on function public.reorder_households(uuid[]) from public, anon;
grant execute on function public.reorder_households(uuid[]) to authenticated;

-- Сколько домов у человека всего. Вызывается под блокировкой его же ключа предела.
create function private.check_memberships_limit(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.household_members where user_id = p_user_id) >= 5 then
    raise exception 'Предел: не больше 5 домов' using errcode = 'LM429', hint = 'memberships:5';
  end if;
end;
$$;

revoke all on function private.check_memberships_limit(uuid) from public, anon, authenticated;

-- Как в 0017, плюс предел пяти домов.
create or replace function public.create_household(p_name text, p_display_name text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_household_id uuid;
begin
  if v_user_id is null then
    raise exception 'Требуется вход' using errcode = '28000';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('limit:households:' || v_user_id::text, 0));
  if (
    select count(*) from public.household_members
    where user_id = v_user_id and role = 'owner'
  ) >= 3 then
    raise exception 'Предел: не больше 3 своих домов' using errcode = 'LM429', hint = 'households:3';
  end if;
  perform private.check_memberships_limit(v_user_id);

  insert into public.households (name)
  values (btrim(p_name))
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role, display_name)
  values (v_household_id, v_user_id, 'owner', private.clean_name(p_display_name));

  return v_household_id;
end;
$$;

-- Как в 0003, плюс предел пяти домов. Проверка — после «уже в доме»: тот, кто открыл
-- ссылку в свой же дом, отказа не получает. И до того, как ссылка израсходована.
create or replace function public.join_household(p_token text, p_display_name text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_invite_id uuid;
  v_household_id uuid;
begin
  if v_user_id is null then
    raise exception 'Требуется вход' using errcode = '28000';
  end if;

  select i.id, i.household_id
  into v_invite_id, v_household_id
  from public.household_invites i
  where i.token_hash = private.hash_token(p_token) and i.expires_at > now()
  for update;

  if v_invite_id is null then
    raise exception 'Ссылка недействительна, истекла или уже использована' using errcode = 'P0002';
  end if;

  -- Тот, кто уже в доме, ссылку не расходует.
  if private.is_member(v_household_id) then
    return v_household_id;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('limit:households:' || v_user_id::text, 0));
  perform private.check_memberships_limit(v_user_id);

  delete from public.household_invites where id = v_invite_id;

  insert into public.household_members (household_id, user_id, role, display_name)
  values (v_household_id, v_user_id, 'member', private.clean_name(p_display_name));

  -- При первом запуске приложение само создаёт пользователю дом. Если он так и остался
  -- пустым и в нём больше никого нет, после вступления в чужой дом он не нужен.
  delete from public.households h
  where h.id <> v_household_id
    and exists (
      select 1 from public.household_members m
      where m.household_id = h.id and m.user_id = v_user_id
    )
    and not exists (
      select 1 from public.household_members m
      where m.household_id = h.id and m.user_id <> v_user_id
    )
    and not exists (select 1 from public.sections s where s.household_id = h.id)
    and not exists (select 1 from public.shopping_items i where i.household_id = h.id)
    and not exists (select 1 from public.household_invites i where i.household_id = h.id);

  return v_household_id;
end;
$$;
