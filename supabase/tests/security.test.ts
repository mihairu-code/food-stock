import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  ALICE,
  BOB,
  CAROL,
  SUPABASE_STUB,
  affected,
  as,
  createHousehold,
  createSection,
  db,
  rows,
  startDb,
  type TestUser,
} from './testDb'

/**
 * Права доступа целиком (аудит безопасности перед запуском, 29.11.2026).
 *
 * Первая часть проверяет каталог базы: что вообще открыто ролям anon и authenticated.
 * Supabase по умолчанию выдаёт обеим ролям все права на новые таблицы и функции в public,
 * поэтому каждая следующая миграция должна закрывать лишнее сама — эти тесты ловят забытое.
 * Вторая часть — те же права на деле: чужой дом, участник без прав владельца, удалённый
 * участник. По тем же правилам RLS Realtime решает, кому отправить изменения строк.
 */

/** Функции, которые приложение вызывает через Data API. Новую — добавить сюда осознанно. */
const APP_FUNCTIONS = [
  'public.complete_merge(text,text)',
  'public.create_household(text,text)',
  'public.create_invite(uuid)',
  'public.create_merge_ticket()',
  'public.delete_household(uuid)',
  'public.delete_my_account()',
  'public.join_household(text,text)',
  'public.leave_household(uuid,uuid)',
  'public.mark_visit()',
  'public.preview_merge(text)',
  'public.purchase_shopping_item(uuid,uuid,boolean)',
  'public.reorder_households(uuid[])',
  'public.reorder_products(uuid,uuid[])',
  'public.reorder_sections(uuid[])',
  'public.reorder_shopping(uuid[])',
  'public.send_feedback(text,text,text,jsonb)',
  'public.sync_profile(text,text)',
  // Нужны политикам RLS: их проверки выполняются с правами вызывающего.
  'private.is_member(uuid)',
  'private.is_owner(uuid)',
]

/** Права роли authenticated на таблицы: всё остальное делается только через функции. */
const APP_TABLE_RIGHTS = {
  'public.households': ['SELECT', 'UPDATE'],
  'public.household_members': ['DELETE', 'SELECT', 'UPDATE (display_name)'],
  'public.household_invites': ['DELETE', 'SELECT (created_at, created_by, expires_at, household_id, id)'],
  'public.sections': ['DELETE', 'INSERT', 'SELECT', 'UPDATE'],
  'public.products': ['DELETE', 'INSERT', 'SELECT', 'UPDATE'],
  'public.shopping_items': ['DELETE', 'INSERT', 'SELECT', 'UPDATE'],
}

const HOME_TABLES = ['sections', 'products', 'shopping_items'] as const

/** Права роли на таблицы и столбцы схем public и private, по таблицам. */
async function tableRights(role: string): Promise<Record<string, string[]>> {
  const found = await rows<{ name: string; rights: string[] }>(
    `with tables as (
       select c.oid, n.nspname || '.' || c.relname as name, c.relacl
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname in ('public', 'private') and c.relkind in ('r', 'v', 'm', 'p')
     ),
     whole as (
       select t.name, a.privilege_type as priv
       from tables t, aclexplode(t.relacl) a
       where a.grantee = $1::regrole
     ),
     columns as (
       select t.name, a.privilege_type || ' (' || string_agg(att.attname, ', ' order by att.attname) || ')' as priv
       from tables t
       join pg_attribute att on att.attrelid = t.oid and att.attnum > 0 and not att.attisdropped
       cross join aclexplode(att.attacl) a
       where a.grantee = $1::regrole
       group by t.name, a.privilege_type
     )
     select name, array_agg(priv order by priv) as rights
     from (select * from whole union all select * from columns) all_rights
     group by name`,
    [role],
  )
  return Object.fromEntries(found.map(({ name, rights }) => [name, rights]))
}

/** Функции схем public и private, которые роль может выполнить. */
async function executableBy(role: string): Promise<string[]> {
  const found = await rows<{ fn: string }>(
    `select n.nspname || '.' || p.proname || '(' ||
       coalesce((select string_agg(format_type(t, null), ',' order by i)
                 from unnest(p.proargtypes::oid[]) with ordinality as a (t, i)), '') || ')' as fn
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and has_function_privilege($1, p.oid, 'execute')
     order by 1`,
    [role],
  )
  return found.map(({ fn }) => fn)
}

beforeAll(() => startDb([ALICE, BOB, CAROL]))

describe('каталог базы: что открыто снаружи', () => {
  it('RLS включён на каждой таблице схемы public', async () => {
    const withoutRls = await rows(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity`,
    )
    expect(withoutRls).toEqual([])
  })

  it('в Realtime публикуются только таблицы дома, и у всех включён RLS', async () => {
    const published = await rows<{ name: string; rls: boolean }>(
      `select pt.schemaname || '.' || pt.tablename as name, c.relrowsecurity as rls
       from pg_publication_tables pt
       join pg_namespace n on n.nspname = pt.schemaname
       join pg_class c on c.relnamespace = n.oid and c.relname = pt.tablename
       where pt.pubname = 'supabase_realtime'
       order by 1`,
    )
    expect(published.map(({ name }) => name).sort()).toEqual(Object.keys(APP_TABLE_RIGHTS).sort())
    expect(published.every(({ rls }) => rls)).toBe(true)
  })

  it('без входа нет прав ни на одну таблицу и ни на одну функцию', async () => {
    expect(await tableRights('anon')).toEqual({})
    expect(await executableBy('anon')).toEqual([])
  })

  it('схема private закрыта для гостя без входа', async () => {
    const [{ usage }] = await rows<{ usage: boolean }>(`select has_schema_privilege('anon', 'private', 'usage') as usage`)
    expect(usage).toBe(false)
  })

  it('вошедший пользователь выполняет только функции приложения', async () => {
    expect(await executableBy('authenticated')).toEqual([...APP_FUNCTIONS].sort())
  })

  it('права вошедшего на таблицы — ровно те, что нужны приложению; таблицы private закрыты', async () => {
    expect(await tableRights('authenticated')).toEqual(APP_TABLE_RIGHTS)
    await as(ALICE, async () => {
      for (const table of ['merge_tickets', 'user_activity', 'feedback', 'audit_log']) {
        await expect(db.query(`select 1 from private.${table}`)).rejects.toThrow(/permission denied/)
      }
    })
  })

  it('у каждой функции пустой search_path: подменить таблицу своей схемой нельзя', async () => {
    const unsafe = await rows(
      `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private')
         and not coalesce(p.proconfig @> array['search_path=""'], false)`,
    )
    expect(unsafe).toEqual([])
  })

  it('гость без входа не вызывает ни одной функции, даже служебной', async () => {
    const functions = await rows<{ call: string }>(
      `select format('select %I.%I(%s)', n.nspname, p.proname,
         coalesce((select string_agg('null::' || format_type(t, null), ', ')
                   from unnest(p.proargtypes::oid[]) t), '')) as call
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private') and p.prorettype <> 'trigger'::regtype`,
    )
    expect(functions.length).toBeGreaterThan(APP_FUNCTIONS.length)
    await as(null, async () => {
      for (const { call } of functions) {
        await expect(db.query(call), call).rejects.toThrow(/permission denied/)
      }
    })
  })
})

describe('права на деле', () => {
  let home: string
  let fridge: string
  let product: string
  let item: string
  let invite: string
  let strangerHome: string
  let strangerShelf: string

  beforeAll(async () => {
    // Алиса — владелец, Боб — участник по ссылке, Кэрол — посторонняя со своим домом.
    home = await createHousehold(ALICE, 'Дом Алисы')
    fridge = await createSection(ALICE, home, 'Холодильник')
    const token = await as(ALICE, async () => {
      ;[{ id: product }] = await rows<{ id: string }>(
        `insert into public.products (household_id, section_id, name, kind) values ($1, $2, 'Молоко', 'staple') returning id`,
        [home, fridge],
      )
      ;[{ id: item }] = await rows<{ id: string }>(
        `insert into public.shopping_items (household_id, name) values ($1, 'Хлеб') returning id`,
        [home],
      )
      const [created] = await rows<{ token: string }>(`select public.create_invite($1) as token`, [home])
      return created.token
    })
    await as(BOB, () => rows(`select public.join_household($1, 'Боб')`, [token]))
    await as(ALICE, async () => {
      // Ссылка, которую никто не использовал: её видят участники, отзывает владелец.
      await rows(`select public.create_invite($1)`, [home])
      ;[{ id: invite }] = await rows<{ id: string }>(`select id from public.household_invites where household_id = $1`, [home])
    })
    strangerHome = await createHousehold(CAROL, 'Дом Кэрол')
    strangerShelf = await createSection(CAROL, strangerHome, 'Полка')
  })

  /** Сколько строк дома Алисы видит пользователь в каждой таблице. */
  const visibleRows = (user: typeof ALICE) =>
    as(user, async () => {
      const counts: Record<string, number> = {}
      for (const table of [...HOME_TABLES, 'household_members', 'household_invites'] as const) {
        const [{ n }] = await rows<{ n: number }>(
          `select count(*)::int as n from public.${table} where household_id = $1`,
          [home],
        )
        counts[table] = n
      }
      const [{ n }] = await rows<{ n: number }>(`select count(*)::int as n from public.households where id = $1`, [home])
      counts.households = n
      return counts
    })

  describe('посторонний не видит и не меняет чужой дом', () => {
    it('ни одной строки ни в одной таблице', async () => {
      expect(await visibleRows(CAROL)).toEqual({
        sections: 0,
        products: 0,
        shopping_items: 0,
        household_members: 0,
        household_invites: 0,
        households: 0,
      })
    })

    it('обновить и удалить нечего: строки чужого дома для него не существуют', async () => {
      await as(CAROL, async () => {
        for (const table of HOME_TABLES) {
          expect(await affected(`update public.${table} set name = 'Взлом' where household_id = $1`, [home])).toBe(0)
          expect(await affected(`delete from public.${table} where household_id = $1`, [home])).toBe(0)
        }
        expect(await affected(`update public.households set name = 'Взлом' where id = $1`, [home])).toBe(0)
        expect(await affected(`delete from public.household_members where household_id = $1`, [home])).toBe(0)
        expect(await affected(`update public.household_members set display_name = 'Взлом' where household_id = $1`, [home])).toBe(0)
        expect(await affected(`delete from public.household_invites where household_id = $1`, [home])).toBe(0)
      })
      expect(await visibleRows(ALICE)).toMatchObject({ sections: 1, products: 1, shopping_items: 1, household_members: 2 })
    })

    it('добавить в чужой дом и перенести туда своё нельзя', async () => {
      await as(CAROL, async () => {
        await expect(db.query(`insert into public.sections (household_id, name) values ($1, 'Подкинутый')`, [home])).rejects.toThrow(
          /row-level security/,
        )
        await expect(
          db.query(`insert into public.shopping_items (household_id, name) values ($1, 'Подкинутое')`, [home]),
        ).rejects.toThrow(/row-level security/)
        await expect(
          db.query(`update public.sections set household_id = $1 where id = $2`, [home, strangerShelf]),
        ).rejects.toThrow(/row-level security/)
      })
    })

    it('функции с чужим домом не срабатывают', async () => {
      await as(CAROL, async () => {
        await expect(db.query(`select public.create_invite($1)`, [home])).rejects.toThrow(/только владелец/)
        await expect(db.query(`select public.leave_household($1)`, [home])).rejects.toThrow(/не участник/)
        await expect(db.query(`select public.delete_household($1)`, [home])).rejects.toThrow(/только владелец/)
        await expect(db.query(`select public.purchase_shopping_item($1, $2, true)`, [item, strangerShelf])).rejects.toThrow(
          /не найдена/,
        )
        await rows(`select public.reorder_products($1, array[$2]::uuid[])`, [strangerShelf, product])
        await rows(`select public.reorder_sections(array[$1]::uuid[])`, [fridge])
        await rows(`select public.reorder_shopping(array[$1, $2]::uuid[])`, [product, item])
      })
      const [moved] = await as(ALICE, () =>
        rows(`select section_id, sort_order, shopping_order from public.products where id = $1`, [product]),
      )
      expect(moved).toEqual({ section_id: fridge, sort_order: null, shopping_order: null })
      const [section] = await as(ALICE, () => rows(`select sort_order from public.sections where id = $1`, [fridge]))
      expect(section).toEqual({ sort_order: 0 })
    })
  })

  describe('участник без прав владельца', () => {
    it('не удаляет ни владельца, ни себя в обход «Покинуть дом»', async () => {
      await as(BOB, async () => {
        expect(await affected(`delete from public.household_members where household_id = $1`, [home])).toBe(0)
      })
      expect((await visibleRows(ALICE)).household_members).toBe(2)
    })

    it('не переименовывает дом, не создаёт и не отзывает ссылки', async () => {
      await as(BOB, async () => {
        expect(await affected(`update public.households set name = 'Дом Боба', icon = '🏴' where id = $1`, [home])).toBe(0)
        await expect(db.query(`select public.create_invite($1)`, [home])).rejects.toThrow(/только владелец/)
        expect(await affected(`delete from public.household_invites where id = $1`, [invite])).toBe(0)
        await expect(db.query(`select token_hash from public.household_invites`)).rejects.toThrow(/permission denied/)
      })
    })

    it('не удаляет дом и не назначает себя наследником', async () => {
      await as(BOB, async () => {
        await expect(db.query(`select public.delete_household($1)`, [home])).rejects.toThrow(/только владелец/)
        await expect(db.query(`select public.leave_household($1, $2)`, [home, BOB.id])).rejects.toThrow(/только владелец/)
      })
      expect(await visibleRows(ALICE)).toMatchObject({ sections: 1, products: 1, household_members: 2 })
      expect(await as(ALICE, () => rows(`select role from public.household_members where user_id = $1`, [BOB.id]))).toEqual([
        { role: 'member' },
      ])
    })

    it('в своей строке меняет только имя: роль, дом, почту, фото и устройство — нет', async () => {
      await as(BOB, async () => {
        for (const change of [
          `role = 'owner'`,
          `user_id = '${CAROL.id}'`,
          `household_id = '${home}'`,
          `account_email = 'boss@example.com'`,
          `avatar_url = 'https://evil.example/a.png'`,
          `device = 'Взлом'`,
        ]) {
          await expect(db.query(`update public.household_members set ${change} where user_id = $1`, [BOB.id]), change).rejects.toThrow(
            /permission denied/,
          )
        }
        expect(await affected(`update public.household_members set display_name = 'Боб Б.' where user_id = $1`, [BOB.id])).toBe(1)
        // Чужое имя не меняется: строка Алисы для такой правки не существует.
        expect(await affected(`update public.household_members set display_name = 'Взлом' where user_id = $1`, [ALICE.id])).toBe(0)
      })
    })

    it('вступить в дом самому, без ссылки, нельзя', async () => {
      await as(CAROL, async () => {
        await expect(
          db.query(`insert into public.household_members (household_id, user_id, role) values ($1, $2, 'owner')`, [home, CAROL.id]),
        ).rejects.toThrow(/permission denied/)
      })
    })
  })

  describe('удалённый участник', () => {
    beforeAll(async () => {
      await as(ALICE, () => rows(`delete from public.household_members where household_id = $1 and user_id = $2`, [home, BOB.id]))
    })

    it('больше не видит ни одной строки дома — по этим же правилам Realtime перестаёт слать ему изменения', async () => {
      expect(await visibleRows(BOB)).toEqual({
        sections: 0,
        products: 0,
        shopping_items: 0,
        household_members: 0,
        household_invites: 0,
        households: 0,
      })
    })

    it('ничего не меняет и не возвращается сам', async () => {
      await as(BOB, async () => {
        for (const table of HOME_TABLES) {
          expect(await affected(`delete from public.${table} where household_id = $1`, [home])).toBe(0)
        }
        await expect(db.query(`insert into public.sections (household_id, name) values ($1, 'Назад')`, [home])).rejects.toThrow(
          /row-level security/,
        )
        await expect(db.query(`select public.leave_household($1)`, [home])).rejects.toThrow(/не участник/)
      })
      expect(await visibleRows(ALICE)).toMatchObject({ sections: 1, products: 1, shopping_items: 1, household_members: 1 })
    })
  })
})

// ---------------------------------------------------------------------------
// Исправления по итогам аудита (миграции 0015–0021)
// ---------------------------------------------------------------------------

let nextUser = 0x100
/** Новый пользователь: анонимный или, с почтой, вошедший через Google. */
async function newUser(email?: string): Promise<TestUser> {
  const id = `00000000-0000-0000-0000-${(nextUser++).toString(16).padStart(12, '0')}`
  await db.query(`insert into auth.users (id, email, is_anonymous) values ($1, $2, $3)`, [id, email ?? null, !email])
  return email ? { id, email } : { id }
}

async function inviteTo(owner: TestUser, home: string, guest: TestUser): Promise<void> {
  const [{ token }] = await as(owner, () => rows<{ token: string }>(`select public.create_invite($1) as token`, [home]))
  await as(guest, () => rows(`select public.join_household($1, 'Гость')`, [token]))
}

/** Ошибка предела: код LM429 и подсказка «что:сколько». */
async function expectLimit(run: Promise<unknown>, hint: string): Promise<void> {
  await expect(run).rejects.toMatchObject({ code: 'LM429', hint })
}

const auditOf = (household: string) =>
  rows<{ event: string; user_id: string | null; actor_id: string | null }>(
    `select event, user_id, actor_id from private.audit_log where household_id = $1 order by id`,
    [household],
  )

describe('ночная уборка просроченного (0015)', () => {
  it('удаляет просроченные билеты слияния, ссылки и записи журнала старше 90 дней, свежие оставляет', async () => {
    const owner = await newUser()
    const home = await createHousehold(owner, 'Уборка')
    await db.exec(`
      insert into private.merge_tickets (token_hash, user_id, expires_at) values
        ('old', '${owner.id}', now() - interval '1 minute'), ('fresh', '${owner.id}', now() + interval '1 day');
      insert into public.household_invites (household_id, token_hash, expires_at) values
        ('${home}', 'old-invite', now() - interval '1 minute'), ('${home}', 'fresh-invite', now() + interval '7 days');
      insert into private.audit_log (at, event, household_id) values
        (now() - interval '91 days', 'invite_created', '${home}'), (now() - interval '89 days', 'invite_created', '${home}');
    `)
    await db.query(`select private.forget_expired()`)

    expect(await rows(`select token_hash from private.merge_tickets where user_id = $1`, [owner.id])).toEqual([
      { token_hash: 'fresh' },
    ])
    expect(await rows(`select token_hash from public.household_invites where household_id = $1`, [home])).toEqual([
      { token_hash: 'fresh-invite' },
    ])
    expect(
      await rows(`select count(*)::int as n from private.audit_log where household_id = $1 and at < now() - interval '90 days'`, [home]),
    ).toEqual([{ n: 0 }])
  })
})

describe('журнал действий (0016)', () => {
  it('записывает вступление, ссылку, удаление участника, уход и удаление дома — только идентификаторы', async () => {
    const owner = await newUser()
    const guest = await newUser()
    const leaver = await newUser()
    const home = await createHousehold(owner, 'Журнал')
    await inviteTo(owner, home, guest)
    await inviteTo(owner, home, leaver)
    await as(owner, () => rows(`delete from public.household_members where household_id = $1 and user_id = $2`, [home, guest.id]))
    await as(leaver, () => rows(`select public.leave_household($1)`, [home]))

    expect(await auditOf(home)).toEqual([
      { event: 'member_added', user_id: owner.id, actor_id: owner.id },
      { event: 'invite_created', user_id: null, actor_id: owner.id },
      { event: 'member_added', user_id: guest.id, actor_id: guest.id },
      { event: 'invite_created', user_id: null, actor_id: owner.id },
      { event: 'member_added', user_id: leaver.id, actor_id: leaver.id },
      { event: 'member_deleted', user_id: guest.id, actor_id: owner.id },
      { event: 'member_deleted', user_id: leaver.id, actor_id: leaver.id },
    ])
    const [columns] = await rows<{ names: string[] }>(
      `select array_agg(attname::text order by attnum) as names from pg_attribute
       where attrelid = 'private.audit_log'::regclass and attnum > 0 and not attisdropped`,
    )
    expect(columns.names).toEqual(['id', 'at', 'event', 'household_id', 'user_id', 'actor_id'])
  })

  it('удаление дома записывается без автора, если его удалила сама база', async () => {
    const owner = await newUser()
    const home = await createHousehold(owner, 'Снос')
    await db.query(`select set_config('request.jwt.claims', '', false)`)
    await db.query(`delete from public.households where id = $1`, [home])
    expect(await auditOf(home)).toContainEqual({ event: 'household_deleted', user_id: null, actor_id: null })
  })
})

describe('пределы на объём данных (0017)', () => {
  let owner: TestUser
  let home: string
  let shelf: string

  beforeAll(async () => {
    owner = await newUser()
    home = await createHousehold(owner, 'Склад')
    shelf = await createSection(owner, home, 'Полка')
  })

  it('не больше 30 разделов в доме', async () => {
    await as(owner, () =>
      rows(`insert into public.sections (household_id, name) select $1, 'Раздел ' || n from generate_series(2, 30) n`, [home]),
    )
    await as(owner, () =>
      expectLimit(db.query(`insert into public.sections (household_id, name) values ($1, 'Тридцать первый')`, [home]), 'sections:30'),
    )
  })

  it('не больше 300 продуктов: одной большой вставкой предел не обойти', async () => {
    await as(owner, async () => {
      await expectLimit(
        db.query(
          `insert into public.products (household_id, section_id, name, kind)
           select $1, $2, 'Продукт ' || n, 'staple' from generate_series(1, 301) n`,
          [home, shelf],
        ),
        'products:300',
      )
      await rows(
        `insert into public.products (household_id, section_id, name, kind)
         select $1, $2, 'Продукт ' || n, 'staple' from generate_series(1, 300) n`,
        [home, shelf],
      )
      await expectLimit(
        db.query(`insert into public.products (household_id, section_id, name, kind) values ($1, $2, 'Лишний', 'staple')`, [home, shelf]),
        'products:300',
      )
    })
  })

  it('купить ручную позицию в полный дом нельзя, и позиция остаётся в покупках', async () => {
    const [{ id }] = await as(owner, () =>
      rows<{ id: string }>(`insert into public.shopping_items (household_id, name) values ($1, 'Хлеб') returning id`, [home]),
    )
    await as(owner, () => expectLimit(db.query(`select public.purchase_shopping_item($1, $2, true)`, [id, shelf]), 'products:300'))
    expect(await rows(`select name from public.shopping_items where id = $1`, [id])).toEqual([{ name: 'Хлеб' }])
  })

  it('перенос продукта в полный дом тоже упирается в предел', async () => {
    const otherHome = await createHousehold(owner, 'Дача')
    const otherShelf = await createSection(owner, otherHome, 'Полка')
    const [{ id }] = await as(owner, () =>
      rows<{ id: string }>(
        `insert into public.products (household_id, section_id, name, kind) values ($1, $2, 'Варенье', 'staple') returning id`,
        [otherHome, otherShelf],
      ),
    )
    await as(owner, () =>
      expectLimit(db.query(`update public.products set household_id = $1, section_id = $2 where id = $3`, [home, shelf, id]), 'products:300'),
    )
  })

  it('не больше 30 ручных покупок', async () => {
    await as(owner, async () => {
      await rows(`delete from public.shopping_items where household_id = $1`, [home])
      await rows(`insert into public.shopping_items (household_id, name) select $1, 'Покупка ' || n from generate_series(1, 30) n`, [home])
      await expectLimit(db.query(`insert into public.shopping_items (household_id, name) values ($1, 'Лишняя')`, [home]), 'shopping_items:30')
    })
  })

  it('не больше 20 действующих ссылок; просроченные не считаются', async () => {
    const host = await newUser()
    const hall = await createHousehold(host, 'Приглашения')
    await db.query(
      `insert into public.household_invites (household_id, token_hash, expires_at)
       select $1, 'expired-' || n, now() - interval '1 day' from generate_series(1, 5) n`,
      [hall],
    )
    await as(host, async () => {
      for (let i = 0; i < 20; i++) await rows(`select public.create_invite($1)`, [hall])
      await expectLimit(db.query(`select public.create_invite($1)`, [hall]), 'household_invites:20')
    })
  })

  it('владелец не больше чем 3 домов; в чужие дома вступать можно', async () => {
    const builder = await newUser()
    // В домах есть разделы: пустой дом при вступлении в чужой удаляется сам (0003).
    for (const name of ['Первый', 'Второй', 'Третий']) await createSection(builder, await createHousehold(builder, name), 'Полка')
    await as(builder, () => expectLimit(db.query(`select public.create_household('Четвёртый', '')`), 'households:3'))

    const host = await newUser()
    await inviteTo(host, await createHousehold(host, 'Чужой'), builder)
    expect(await rows(`select count(*)::int as n from public.household_members where user_id = $1`, [builder.id])).toEqual([{ n: 4 }])
  })
})

describe('удаление аккаунта (0018)', () => {
  it('один в доме: дом со всеми данными исчезает, пользователь удалён, отзыв остаётся без автора', async () => {
    const user = await newUser('leaving@example.com')
    const home = await createHousehold(user, 'Только мой')
    const shelf = await createSection(user, home, 'Полка')
    await as(user, async () => {
      await rows(`insert into public.products (household_id, section_id, name, kind) values ($1, $2, 'Сыр', 'staple')`, [home, shelf])
      await rows(`select public.send_feedback('idea', 'Спасибо', null, '{}')`)
      await rows(`select public.delete_my_account()`)
    })

    expect(await rows(`select 1 from auth.users where id = $1`, [user.id])).toEqual([])
    expect(await rows(`select 1 from public.households where id = $1`, [home])).toEqual([])
    expect(await rows(`select 1 from public.products where household_id = $1`, [home])).toEqual([])
    expect(await rows(`select user_id from private.feedback where message = 'Спасибо'`)).toEqual([{ user_id: null }])
    expect(await rows(`select event from private.audit_log where user_id = $1 and event = 'account_deleted'`, [user.id])).toEqual([
      { event: 'account_deleted' },
    ])
  })

  it('владелец общего дома: дом и данные остаются, владельцем становится тот, кто в доме дольше всех', async () => {
    const owner = await newUser()
    const first = await newUser()
    const second = await newUser()
    const home = await createHousehold(owner, 'Общий')
    const shelf = await createSection(owner, home, 'Полка')
    await inviteTo(owner, home, first)
    await inviteTo(owner, home, second)
    await as(owner, () => rows(`select public.delete_my_account()`))

    expect(await rows(`select user_id, role from public.household_members where household_id = $1 order by created_at`, [home])).toEqual([
      { user_id: first.id, role: 'owner' },
      { user_id: second.id, role: 'member' },
    ])
    expect(await as(first, () => rows(`select id from public.sections where household_id = $1`, [home]))).toEqual([{ id: shelf }])
  })

  it('без входа удалить ничего нельзя', async () => {
    await as(null, () => expect(db.query(`select public.delete_my_account()`)).rejects.toThrow(/permission denied/))
  })

  it('удаление пользователя в дашборде не оставляет домов без участников и без владельца', async () => {
    const lonely = await newUser()
    const lonelyHome = await createHousehold(lonely, 'Брошенный')
    const owner = await newUser()
    const member = await newUser()
    const shared = await createHousehold(owner, 'Совместный')
    await inviteTo(owner, shared, member)

    await db.query(`delete from auth.users where id in ($1, $2)`, [lonely.id, owner.id])

    expect(await rows(`select 1 from public.households where id = $1`, [lonelyHome])).toEqual([])
    expect(await rows(`select user_id, role from public.household_members where household_id = $1`, [shared])).toEqual([
      { user_id: member.id, role: 'owner' },
    ])
  })

  it('миграция удаляет дома, оставшиеся без участников раньше', async () => {
    const old = new PGlite()
    await old.exec(SUPABASE_STUB)
    const migrations = new URL('../migrations/', import.meta.url)
    const files = readdirSync(migrations).sort()
    const apply = (file: string) => old.exec(readFileSync(new URL(file, migrations), 'utf8'))
    for (const file of files.filter((name) => name < '0018')) await apply(file)
    await old.exec(`
      insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000e1');
      insert into public.households (id, name) values
        ('00000000-0000-0000-0000-0000000000e2', 'Брошенный'), ('00000000-0000-0000-0000-0000000000e3', 'Живой');
      insert into public.household_members (household_id, user_id, role)
        values ('00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000e1', 'owner');
    `)
    for (const file of files.filter((name) => name >= '0018')) await apply(file)
    expect((await old.query(`select name from public.households`)).rows).toEqual([{ name: 'Живой' }])
    await old.close()
  })
})

describe('почта участника (0019)', () => {
  it('в строке участника почты нет ни после sync_profile, ни после прямой записи базой', async () => {
    const user = await newUser('private@example.com')
    const home = await createHousehold(user, 'Почта')
    await as(user, () => rows(`select public.sync_profile('Safari · Mac', '')`))
    await db.query(`update public.household_members set account_email = 'leak@example.com' where household_id = $1`, [home])
    expect(await rows(`select account_email, device from public.household_members where household_id = $1`, [home])).toEqual([
      { account_email: null, device: 'Safari · Mac' },
    ])
  })
})

describe('автор строки (0020)', () => {
  it('автором всегда записывается тот, кто добавил строку, и поменять его нельзя', async () => {
    const owner = await newUser()
    const other = await newUser()
    const home = await createHousehold(owner, 'Авторы')
    const shelf = await createSection(owner, home, 'Полка')
    await as(owner, async () => {
      const [product] = await rows<{ id: string; created_by: string }>(
        `insert into public.products (household_id, section_id, name, kind, created_by)
         values ($1, $2, 'Чужое имя', 'staple', $3) returning id, created_by`,
        [home, shelf, other.id],
      )
      expect(product.created_by).toBe(owner.id)
      await rows(`update public.products set created_by = $1 where id = $2`, [other.id, product.id])
      expect(await rows(`select created_by from public.products where id = $1`, [product.id])).toEqual([{ created_by: owner.id }])

      const [item] = await rows<{ id: string; created_by: string }>(
        `insert into public.shopping_items (household_id, name, created_by) values ($1, 'Мука', $2) returning id, created_by`,
        [home, other.id],
      )
      expect(item.created_by).toBe(owner.id)
    })
  })
})

describe('удаление дома и наследник владельца (0022)', () => {
  const membersOf = (home: string) =>
    rows<{ user_id: string; role: string }>(
      `select user_id, role from public.household_members where household_id = $1 order by created_at, user_id`,
      [home],
    )

  it('один в доме: владелец удаляет дом со всеми данными, журнал называет его автором', async () => {
    const owner = await newUser()
    const home = await createHousehold(owner, 'Лишний')
    const shelf = await createSection(owner, home, 'Полка')
    await as(owner, async () => {
      await rows(`insert into public.products (household_id, section_id, name, kind) values ($1, $2, 'Сыр', 'staple')`, [home, shelf])
      await rows(`insert into public.shopping_items (household_id, name) values ($1, 'Хлеб')`, [home])
      await rows(`select public.create_invite($1)`, [home])
      await rows(`select public.delete_household($1)`, [home])
    })

    for (const table of ['sections', 'products', 'shopping_items', 'household_invites', 'household_members']) {
      expect(await rows(`select 1 from public.${table} where household_id = $1`, [home]), table).toEqual([])
    }
    expect(await rows(`select 1 from public.households where id = $1`, [home])).toEqual([])
    expect(await auditOf(home)).toContainEqual({ event: 'household_deleted', user_id: null, actor_id: owner.id })
    expect(await auditOf(home)).toContainEqual({ event: 'member_deleted', user_id: owner.id, actor_id: owner.id })
  })

  it('общий дом: владелец удаляет его у всех, у участника остаётся только свой дом', async () => {
    const owner = await newUser()
    const member = await newUser()
    const home = await createHousehold(owner, 'Общий на снос')
    const memberHome = await createHousehold(member, 'Свой')
    // Пустой свой дом исчез бы при вступлении по ссылке (0003), раздел его сохраняет.
    await createSection(member, memberHome, 'Полка')
    await inviteTo(owner, home, member)
    await as(owner, () => rows(`select public.delete_household($1)`, [home]))

    expect(await rows(`select 1 from public.households where id = $1`, [home])).toEqual([])
    expect(await as(member, () => rows(`select household_id from public.household_members where user_id = $1`, [member.id]))).toEqual([
      { household_id: memberHome },
    ])
    expect(await auditOf(home)).toContainEqual({ event: 'member_deleted', user_id: member.id, actor_id: owner.id })
  })

  it('участник, посторонний и гость без входа дом не удаляют', async () => {
    const owner = await newUser()
    const member = await newUser()
    const stranger = await newUser()
    const home = await createHousehold(owner, 'Крепость')
    await inviteTo(owner, home, member)

    await as(member, () => expect(db.query(`select public.delete_household($1)`, [home])).rejects.toThrow(/только владелец/))
    await as(stranger, () => expect(db.query(`select public.delete_household($1)`, [home])).rejects.toThrow(/только владелец/))
    await as(null, () => expect(db.query(`select public.delete_household($1)`, [home])).rejects.toThrow(/permission denied/))
    expect(await membersOf(home)).toEqual([
      { user_id: owner.id, role: 'owner' },
      { user_id: member.id, role: 'member' },
    ])
  })

  it('владелец уходит и сам выбирает наследника — не того, кто в доме дольше всех', async () => {
    const owner = await newUser()
    const first = await newUser()
    const second = await newUser()
    const home = await createHousehold(owner, 'Наследство')
    await inviteTo(owner, home, first)
    await inviteTo(owner, home, second)
    await as(owner, () => rows(`select public.leave_household($1, $2)`, [home, second.id]))

    expect(await membersOf(home)).toEqual([
      { user_id: first.id, role: 'member' },
      { user_id: second.id, role: 'owner' },
    ])
  })

  it('наследник не из этого дома или сам уходящий — отказ, ничего не меняется', async () => {
    const owner = await newUser()
    const member = await newUser()
    const stranger = await newUser()
    const home = await createHousehold(owner, 'Без чужих')
    await inviteTo(owner, home, member)

    await as(owner, async () => {
      await expect(db.query(`select public.leave_household($1, $2)`, [home, stranger.id])).rejects.toThrow(/не участник этого дома/)
      await expect(db.query(`select public.leave_household($1, $2)`, [home, owner.id])).rejects.toThrow(/не участник этого дома/)
    })
    expect(await membersOf(home)).toEqual([
      { user_id: owner.id, role: 'owner' },
      { user_id: member.id, role: 'member' },
    ])
  })

  it('предел трёх своих домов наследнику не мешает', async () => {
    const owner = await newUser()
    const heir = await newUser()
    const home = await createHousehold(owner, 'Четвёртый для наследника')
    for (const name of ['Первый', 'Второй', 'Третий']) await createHousehold(heir, name)
    await inviteTo(owner, home, heir)
    await as(owner, () => rows(`select public.leave_household($1, $2)`, [home, heir.id]))

    expect(await membersOf(home)).toEqual([{ user_id: heir.id, role: 'owner' }])
  })
})

describe('порядок домов и предел пяти домов (0023)', () => {
  const myOrder = (user: TestUser) =>
    as(user, () =>
      rows<{ household_id: string }>(
        `select household_id from public.household_members
         where user_id = $1 order by sort_order nulls last, created_at`,
        [user.id],
      ),
    ).then((list) => list.map((row) => row.household_id))

  it('человек переставляет свои дома; новый дом встаёт в конец', async () => {
    const person = await newUser()
    const first = await createHousehold(person, 'Первый')
    const second = await createHousehold(person, 'Второй')
    await as(person, () => rows(`select public.reorder_households($1)`, [[second, first]]))
    expect(await myOrder(person)).toEqual([second, first])

    const third = await createHousehold(person, 'Третий')
    expect(await myOrder(person)).toEqual([second, first, third])
  })

  it('порядок свой у каждого участника: чужой порядок не меняется', async () => {
    const owner = await newUser()
    const guest = await newUser()
    const shared = await createHousehold(owner, 'Общий')
    const own = await createHousehold(owner, 'Свой')
    await createSection(guest, await createHousehold(guest, 'Гостевой'), 'Полка')
    await inviteTo(owner, shared, guest)

    await as(guest, () => rows(`select public.reorder_households($1)`, [[shared]]))
    // Гость поставил общий дом первым у себя, у владельца порядок прежний.
    expect((await myOrder(guest))[0]).toBe(shared)
    expect(await myOrder(owner)).toEqual([shared, own])
    expect(
      await rows(`select sort_order from public.household_members where household_id = $1 and user_id = $2`, [shared, owner.id]),
    ).toEqual([{ sort_order: null }])
  })

  it('без входа переставить нельзя, а напрямую порядок не записать', async () => {
    const person = await newUser()
    const home = await createHousehold(person, 'Дом')
    await expect(as(null, () => rows(`select public.reorder_households($1)`, [[home]]))).rejects.toThrow()
    await expect(
      as(person, () => rows(`update public.household_members set sort_order = 1 where household_id = $1`, [home])),
    ).rejects.toThrow(/permission denied/)
  })

  it('всего не больше 5 домов: шестой не вступить и не создать', async () => {
    const person = await newUser()
    // В своих домах есть разделы: пустой дом при вступлении в чужой удаляется сам (0003).
    await createSection(person, await createHousehold(person, 'Свой'), 'Полка')
    for (const name of ['Чужой 1', 'Чужой 2', 'Чужой 3', 'Чужой 4']) {
      const host = await newUser()
      await inviteTo(host, await createHousehold(host, name), person)
    }
    expect(await myOrder(person)).toHaveLength(5)

    const host = await newUser()
    const sixth = await createHousehold(host, 'Шестой')
    const [{ token }] = await as(host, () => rows<{ token: string }>(`select public.create_invite($1) as token`, [sixth]))
    await as(person, () => expectLimit(db.query(`select public.join_household($1)`, [token]), 'memberships:5'))
    // Ссылка не израсходована: ею сможет воспользоваться другой.
    expect(await as(host, () => rows(`select 1 from public.household_invites where household_id = $1`, [sixth]))).toHaveLength(1)
    await as(person, () => expectLimit(db.query(`select public.create_household('Ещё один', '')`), 'memberships:5'))
  })

  it('при пяти домах ссылка в дом, где человек уже есть, работает как раньше', async () => {
    const person = await newUser()
    const mine = await createHousehold(person, 'Свой')
    await createSection(person, mine, 'Полка')
    const homes: string[] = []
    for (const name of ['A', 'B', 'C', 'D']) {
      const host = await newUser()
      const home = await createHousehold(host, name)
      homes.push(home)
      await inviteTo(host, home, person)
    }
    const [{ token }] = await as(person, () => rows<{ token: string }>(`select public.create_invite($1) as token`, [mine]))
    const [row] = await as(person, () => rows<{ id: string }>(`select public.join_household($1) as id`, [token]))
    expect(row.id).toBe(mine)
  })
})

describe('права по умолчанию (0021)', () => {
  it('новую функцию в public не вызовет никто, новую таблицу не прочитает гость без входа', async () => {
    await db.exec(`
      create function public.audit_probe() returns integer language sql as 'select 1';
      create table public.audit_probe_table (id integer);
    `)
    try {
      const [rights] = await rows(
        `select has_function_privilege('anon', 'public.audit_probe()', 'execute') as anon_fn,
                has_function_privilege('authenticated', 'public.audit_probe()', 'execute') as auth_fn,
                has_table_privilege('anon', 'public.audit_probe_table', 'select') as anon_table`,
      )
      expect(rights).toEqual({ anon_fn: false, auth_fn: false, anon_table: false })
    } finally {
      await db.exec(`drop function public.audit_probe(); drop table public.audit_probe_table;`)
    }
  })
})
