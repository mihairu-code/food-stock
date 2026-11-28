import { describe, expect, it, vi } from 'vitest'
import { focusField, shakeField, type FocusableField } from './fieldFocus'

/** Поле, которое записывает, что с ним делали, по порядку. */
function fakeField(value: string, setSelectionRange?: () => void) {
  const calls: string[] = []
  const field: FocusableField = {
    value,
    focus: () => void calls.push('focus'),
    select: () => void calls.push('select'),
    setSelectionRange: setSelectionRange ?? ((start, end) => void calls.push(`range ${start}-${end}`)),
    animate: vi.fn(),
  }
  return { field, calls }
}

describe('фокус в поле с ошибкой', () => {
  it('курсор встаёт в конец текста', () => {
    const { field, calls } = fakeField('Молоко')
    focusField(field, 'end')
    expect(calls).toEqual(['focus', 'range 6-6'])
  })

  it('ссылка выделяется целиком', () => {
    const { field, calls } = fakeField('https://example.com/join#abc')
    focusField(field, 'all')
    expect(calls).toEqual(['focus', 'select'])
  })

  it('фокус ставится сразу, в том же вызове: на iPhone иначе не откроется клавиатура', () => {
    const { field, calls } = fakeField('')
    focusField(field, 'end')
    expect(calls[0]).toBe('focus')
  })

  it('поле, где курсор не ставится, всё равно получает фокус', () => {
    const { field, calls } = fakeField('a@b', () => {
      throw new DOMException('not supported', 'InvalidStateError')
    })
    expect(() => focusField(field, 'end')).not.toThrow()
    expect(calls).toEqual(['focus'])
  })
})

describe('встряска поля', () => {
  it('встряхивает поле', () => {
    const { field } = fakeField('')
    shakeField(field, false)
    expect(field.animate).toHaveBeenCalledOnce()
  })

  it('при «уменьшить движение» поле не двигается', () => {
    const { field } = fakeField('')
    shakeField(field, true)
    expect(field.animate).not.toHaveBeenCalled()
  })
})
