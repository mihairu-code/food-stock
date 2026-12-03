import { expect, it } from 'vitest'
import { installLead } from './installLead'

it('на компьютере пояснение говорит про само устройство, а не про браузер', () => {
  expect(installLead({ device: 'mac', method: 'desktop' })).toBe('install.leadMac')
  expect(installLead({ device: 'mac', method: 'safari-mac' })).toBe('install.leadMac')
  expect(installLead({ device: 'windows', method: 'desktop' })).toBe('install.leadWindows')
  expect(installLead({ device: 'computer', method: 'desktop' })).toBe('install.leadComputer')
})

it('телефоны и браузеры, которые не умеют ставить, получают своё пояснение', () => {
  expect(installLead({ device: 'iphone', method: 'ios' })).toBe('install.leadIos')
  expect(installLead({ device: 'ipad', method: 'ios-other' })).toBe('install.leadIos')
  expect(installLead({ device: 'android', method: 'android' })).toBe('install.leadAndroid')
  expect(installLead({ device: 'mac', method: 'none' })).toBe('install.leadNone')
})
