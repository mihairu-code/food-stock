import { readStored, writeStored } from '../storage'

/* Зерно стаи хранится на устройстве: узор и породы карпов те же при каждом запуске
   и после возврата к фону «Карпы». На другом устройстве — свои карпы. */
const KOI_SEED_KEY = 'home-stock:koi-seed'

/** Зерно этого устройства; при первом запуске — случайное, и сразу сохраняется. */
export function readKoiSeed(): number {
  const saved = Number(readStored(KOI_SEED_KEY))
  if (Number.isInteger(saved) && saved > 0) return saved
  // Без хранилища стая своя до перезагрузки.
  const seed = 1 + Math.floor(Math.random() * 0xfffffffe)
  writeStored(KOI_SEED_KEY, String(seed))
  return seed
}
