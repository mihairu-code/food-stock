import { readStored, writeStored } from '../storage'

/* Зерно хранится на устройстве: стая та же при каждом запуске. */
const KOI_SEED_KEY = 'home-stock:koi-seed'

export function readKoiSeed(): number {
  const saved = Number(readStored(KOI_SEED_KEY))
  if (Number.isInteger(saved) && saved > 0) return saved
  // Без хранилища стая своя до перезагрузки.
  const seed = 1 + Math.floor(Math.random() * 0xfffffffe)
  writeStored(KOI_SEED_KEY, String(seed))
  return seed
}
