-- Отзывы из приложения (решение 0024).
--
-- В настройках есть форма «Сообщить об ошибке»: текст, вид («ошибка» или «идея»),
-- по желанию контакт для ответа и снимок служебных сведений на момент отправки (версия,
-- язык, настройки вида, устройство, размер экрана, сколько разделов и продуктов). Названий,
-- имён и почты в снимке нет, человек видит его в форме перед отправкой.
--
-- Отзывы лежат в схеме private: приложение может только отправить отзыв через
-- public.send_feedback, прочитать их нельзя никому снаружи. Автор читает их в дашборде
-- Supabase (Table Editor, схема private, таблица feedback).
--
-- Миграция только добавляет.

create table private.feedback (
  id uuid primary key default gen_random_uuid(),
  -- Кто отправил — только ради лимита. Удалили пользователя (слияние с аккаунтом Google,
  -- заброшенный анонимный) — отзыв остаётся без автора.
  user_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('bug', 'idea')),
  message text not null check (char_length(message) between 1 and 1000),
  contact text check (char_length(contact) between 1 and 100),
  context jsonb not null default '{}' check (jsonb_typeof(context) = 'object' and octet_length(context::text) <= 4000),
  created_at timestamptz not null default now()
);

alter table private.feedback enable row level security;

create index feedback_user_recent on private.feedback (user_id, created_at);

-- Не больше пяти отзывов в сутки от одного пользователя. Превысил — ошибка с кодом FB429,
-- по нему приложение показывает «попробуйте завтра» вместо «не удалось отправить».
create function public.send_feedback(p_kind text, p_message text, p_contact text, p_context jsonb)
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

  -- Два отзыва одновременно: без блокировки оба увидели бы четыре прежних и прошли.
  perform pg_advisory_xact_lock(hashtextextended('feedback:' || v_user::text, 0));

  if (
    select count(*) from private.feedback
    where user_id = v_user and created_at > now() - interval '1 day'
  ) >= 5 then
    raise exception 'Не больше пяти отзывов в сутки' using errcode = 'FB429';
  end if;

  insert into private.feedback (user_id, kind, message, contact, context)
  values (v_user, p_kind, btrim(p_message), nullif(btrim(p_contact), ''), coalesce(p_context, '{}'));
end;
$$;

revoke all on function public.send_feedback(text, text, text, jsonb) from public, anon;
grant execute on function public.send_feedback(text, text, text, jsonb) to authenticated;
