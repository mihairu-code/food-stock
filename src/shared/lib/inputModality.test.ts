import { describe, expect, it } from 'vitest'
import { nextInputModality } from './inputModality'

describe('способ управления', () => {
  it('Tab и Shift+Tab включают обводку фокуса', () => {
    expect(nextInputModality('pointer', { type: 'keydown', key: 'Tab' })).toBe('keyboard')
  })

  it('касание или мышь её снимают', () => {
    expect(nextInputModality('keyboard', { type: 'pointerdown' })).toBe('pointer')
  })

  it('набор текста в поле способ не меняет', () => {
    expect(nextInputModality('pointer', { type: 'keydown', key: 'a' })).toBe('pointer')
    expect(nextInputModality('keyboard', { type: 'keydown', key: 'Enter' })).toBe('keyboard')
  })
})
