-- Пределы на объём данных (аудит безопасности, находки 1 и 12).
--
-- Раньше число разделов, продуктов, покупок, ссылок и домов ничем не ограничивалось, а
-- аккаунт без регистрации создаётся одним нажатием: скрипт мог за час заполнить базу
-- бесплатного тарифа, и тогда правки перестали бы сохраняться у всех. Кроме того, Data API
-- отдаёт не больше 300 строк за запрос (настройка Max rows), и дом с 301 продуктом молча
-- терял бы последние.
--
-- Пределы (выбор владельца, 01.12.2026): в доме не больше 30 разделов, 300 продуктов,
-- 30 ручных покупок и 20 действующих ссылок-приглашений; один человек — владелец не больше
-- чем 3 домов. Живым людям они не мешают: в базе сейчас самое большее 31 продукт в доме.
--
-- Превышение — ошибка с кодом LM429, а в подсказке (hint) — что именно и какой предел,
-- например «products:300». По ним приложение пишет понятный тост.
--
-- Строки, которые уже есть, не трогаются: пределы проверяются при вставке и при переносе
-- строки в другой дом.

create function private.enforce_home_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer := tg_argv[0]::integer;
  v_count integer;
begin
  if tg_op = 'UPDATE' and new.household_id is not distinct from old.household_id then
    return new;
  end if;

  -- Две вставки одновременно: без блокировки обе увидели бы 299 и прошли.
  perform pg_advisory_xact_lock(hashtextextended('limit:' || tg_table_name || ':' || new.household_id::text, 0));

  case tg_table_name
    when 'sections' then
      select count(*) into v_count from public.sections where household_id = new.household_id;
    when 'products' then
      select count(*) into v_count from public.products where household_id = new.household_id;
    when 'shopping_items' then
      select count(*) into v_count from public.shopping_items where household_id = new.household_id;
    when 'household_invites' then
      select count(*) into v_count from public.household_invites
      where household_id = new.household_id and expires_at > now();
  end case;

  if v_count >= v_limit then
    raise exception 'Предел дома: не больше % (%)', v_limit, tg_table_name
      using errcode = 'LM429', hint = tg_table_name || ':' || v_limit;
  end if;
  return new;
end;
$$;

revoke all on function private.enforce_home_limit() from public, anon, authenticated;

create trigger sections_limit
  before insert or update of household_id on public.sections
  for each row execute function private.enforce_home_limit('30');

create trigger products_limit
  before insert or update of household_id on public.products
  for each row execute function private.enforce_home_limit('300');

create trigger shopping_items_limit
  before insert or update of household_id on public.shopping_items
  for each row execute function private.enforce_home_limit('30');

create trigger household_invites_limit
  before insert on public.household_invites
  for each row execute function private.enforce_home_limit('20');

-- Создать дом и стать его владельцем — не больше трёх своих домов. Остальное как в 0003.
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

  insert into public.households (name)
  values (btrim(p_name))
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role, display_name)
  values (v_household_id, v_user_id, 'owner', private.clean_name(p_display_name));

  return v_household_id;
end;
$$;
