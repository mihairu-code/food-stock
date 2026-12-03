import { describe, expect, it } from 'vitest'
import { withOthersInOrder } from './withOthersInOrder'

describe('порядок всех домов после перестановки в меню', () => {
  it('открытый дом стоит на своём месте, другие — в новом порядке', () => {
    expect(withOthersInOrder(['a', 'open', 'b', 'c'], ['c', 'a', 'b'])).toEqual(['c', 'open', 'a', 'b'])
  })

  it('открытый дом первым — так и остаётся', () => {
    expect(withOthersInOrder(['open', 'a', 'b'], ['b', 'a'])).toEqual(['open', 'b', 'a'])
  })
})
