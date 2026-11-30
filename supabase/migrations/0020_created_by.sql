-- Автор строки — всегда тот, кто её добавил (аудит безопасности, находка 9).
--
-- Раньше приложение само присылало created_by, и через Data API туда можно было записать
-- любого другого пользователя, а потом и поменять. Права от автора не зависят, интерфейс
-- его не показывает, но слияние аккаунтов переписывает created_by во всех домах — подменённый
-- автор переехал бы вслед за чужим человеком.
--
-- Теперь, когда строку добавляет человек через Data API (роль authenticated), база сама
-- ставит автором его, а при правке оставляет прежнего. Функции базы с правами владельца
-- (слияние аккаунтов) по-прежнему переписывают автора.
--
-- Миграция только добавляет: приложение присылает created_by как раньше, и он совпадает.

create function private.keep_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      new.created_by := auth.uid();
    else
      new.created_by := old.created_by;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.keep_created_by() from public, anon, authenticated;

create trigger products_created_by
  before insert or update of created_by on public.products
  for each row execute function private.keep_created_by();

create trigger shopping_items_created_by
  before insert or update of created_by on public.shopping_items
  for each row execute function private.keep_created_by();
