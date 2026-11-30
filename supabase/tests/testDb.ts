import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

/**
 * Общая заготовка тестов базы: настоящий Postgres (PGlite, WASM), имитация окружения Supabase
 * и все миграции по порядку. Запросы выполняются от имени разных пользователей так, как
 * их выполнил бы Data API.
 *
 * Окружение Supabase здесь имитируется: схема auth, роли anon/authenticated,
 * права по умолчанию и публикация supabase_realtime. Auth, Realtime и Data API
 * эти тесты не покрывают.
 */
export const SUPABASE_STUB = `
  create schema auth;
  create table auth.users (
    id uuid primary key,
    email text,
    is_anonymous boolean not null default true,
    created_at timestamptz default now(),
    last_sign_in_at timestamptz
  );
  -- Сессии входа и токены обновления — по ним оценивается последний визит (0010).
  -- Типы как в Supabase: refreshed_at без часового пояса, user_id токена — строка.
  create table auth.sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    refreshed_at timestamp
  );
  create table auth.refresh_tokens (
    id bigserial primary key,
    user_id varchar(255),
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema public, auth to anon, authenticated;

  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;
  grant execute on function auth.jwt(), auth.uid() to anon, authenticated;

  -- Supabase выдаёт эти права на всё, что создаётся в public.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;

  create publication supabase_realtime;
`

// Анонимные пользователи: у них есть только идентификатор.
export const ALICE = { id: '00000000-0000-0000-0000-00000000000a' }
export const BOB = { id: '00000000-0000-0000-0000-00000000000b' }
export const CAROL = { id: '00000000-0000-0000-0000-00000000000c' }
/** Пользователь без email — анонимный; с email — вошедший через Google. */
export type TestUser = { id: string; email?: string; avatar?: string }

/** База текущего файла тестов: у каждого файла своя (Vitest изолирует модули). */
export let db: PGlite

/** Выполняет запросы так, как их выполнил бы вошедший пользователь через Data API. */
export async function as<T>(user: TestUser | null, run: () => Promise<T>): Promise<T> {
  const claims = user
    ? JSON.stringify({
        sub: user.id,
        is_anonymous: !user.email,
        ...(user.email ? { email: user.email } : {}),
        // Данные профиля Google приходят в токене.
        ...(user.avatar ? { user_metadata: { avatar_url: user.avatar } } : {}),
      })
    : ''
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [claims])
  await db.exec(`set role ${user ? 'authenticated' : 'anon'}`)
  try {
    return await run()
  } finally {
    await db.exec('reset role')
  }
}

export const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<T>(sql, params)).rows

export const affected = async (sql: string, params: unknown[] = []) =>
  (await db.query(sql, params)).affectedRows ?? 0

export async function createHousehold(owner: TestUser, name: string): Promise<string> {
  return as(owner, async () => {
    const [row] = await rows<{ id: string }>(`select public.create_household($1, $2) as id`, [name, 'Хозяин'])
    return row.id
  })
}

export async function createSection(user: TestUser, householdId: string, name: string): Promise<string> {
  return as(user, async () => {
    const [row] = await rows<{ id: string }>(
      `insert into public.sections (household_id, name) values ($1, $2) returning id`,
      [householdId, name],
    )
    return row.id
  })
}

/** Новая база со всеми миграциями. */
export async function migratedDb(): Promise<PGlite> {
  const fresh = new PGlite()
  await fresh.exec(SUPABASE_STUB)
  const migrations = new URL('../migrations/', import.meta.url)
  for (const file of readdirSync(migrations).sort()) {
    await fresh.exec(readFileSync(new URL(file, migrations), 'utf8'))
  }
  return fresh
}

/** Открывает базу файла тестов и заводит пользователей (анонимных, без почты). */
export async function startDb(users: TestUser[]): Promise<void> {
  db = await migratedDb()
  for (const user of users) {
    await db.query(`insert into auth.users (id) values ($1)`, [user.id])
  }
}
