import { describe, expect, it } from 'vitest'
import type { Membership } from '@/shared/api'
import { placeMemberships } from './placeMemberships'

const home = (id: string): Membership => ({
  household: { id, name: id, icon: null, created_at: '2026-12-01T00:00:00Z' },
  role: 'owner',
})
const ids = (list: Membership[]) => list.map(({ household }) => household.id)

describe('порядок домов после перетаскивания', () => {
  it('дома встают в названном порядке', () => {
    expect(ids(placeMemberships([home('a'), home('b'), home('c')], ['c', 'a', 'b']))).toEqual(['c', 'a', 'b'])
  })

  it('дом, которого нет в порядке (появился во время жеста), остаётся в конце', () => {
    expect(ids(placeMemberships([home('a'), home('b'), home('new')], ['b', 'a']))).toEqual(['b', 'a', 'new'])
  })

  it('незнакомые идентификаторы ничего не добавляют', () => {
    expect(ids(placeMemberships([home('a'), home('b')], ['gone', 'b', 'a']))).toEqual(['b', 'a'])
  })
})
