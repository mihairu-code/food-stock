import { afterEach, expect, it, vi } from 'vitest'
import { onInviteLinkOpened, parseInviteToken } from './inviteToken'

const TOKEN = '0123456789abcdef0123456789abcdef'

it('достаёт токен из ссылки, якоря и из самого токена', () => {
  expect(parseInviteToken(`https://example.com/#join=${TOKEN}`)).toBe(TOKEN)
  expect(parseInviteToken(`#join=${TOKEN}`)).toBe(TOKEN)
  expect(parseInviteToken(`  ${TOKEN.toUpperCase()}\n`)).toBe(TOKEN)
  expect(parseInviteToken(`Заходи: https://example.com/#join=${TOKEN} — жду`)).toBe(TOKEN)
})

it('отклоняет всё, что не похоже на приглашение', () => {
  expect(parseInviteToken('')).toBeNull()
  expect(parseInviteToken('https://example.com/')).toBeNull()
  expect(parseInviteToken(`#join=${TOKEN.slice(1)}`)).toBeNull()
  expect(parseInviteToken(`#join=${TOKEN}0`)).toBeNull()
  expect(parseInviteToken('привет')).toBeNull()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it('ссылка, открытая в уже открытой вкладке, тоже ведёт к вступлению', () => {
  const page = Object.assign(new EventTarget(), { location: { hash: '' } })
  vi.stubGlobal('window', page)
  const join = vi.fn()
  const stop = onInviteLinkOpened(join)

  page.location.hash = '#settings'
  page.dispatchEvent(new Event('hashchange'))
  expect(join).not.toHaveBeenCalled()

  page.location.hash = `#join=${TOKEN}`
  page.dispatchEvent(new Event('hashchange'))
  expect(join).toHaveBeenCalledWith(TOKEN)

  stop()
  page.dispatchEvent(new Event('hashchange'))
  expect(join).toHaveBeenCalledTimes(1)
})
