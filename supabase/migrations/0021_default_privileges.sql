-- Новое в базе закрыто, пока его не открыли явно (аудит безопасности, находка 8).
--
-- Supabase по умолчанию выдаёт ролям anon и authenticated все права на каждую новую таблицу,
-- функцию и последовательность в схеме public, а Postgres — право вызывать любую новую
-- функцию всем (PUBLIC). Поэтому каждая миграция закрывала лишнее вручную, и забытый revoke
-- открыл бы новую функцию через /rest/v1/rpc даже без входа.
--
-- Теперь у объектов, которые создаёт роль postgres (ей выполняются миграции):
-- - новую функцию не может вызвать никто, пока миграция не выдаст grant execute;
-- - новая таблица и последовательность в public недоступны гостю без входа (anon).
--   Вошедшему (authenticated) права на таблицы по-прежнему выдаются по умолчанию, а сужает
--   их RLS и явные revoke/grant, как в 0002.
--
-- На уже созданное это не влияет. Тест каталога (supabase/tests/security.test.ts) сверяет
-- права со списком приложения в любом случае.

alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
