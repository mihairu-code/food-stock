/* Зерно стаи хранится на устройстве: узор и породы карпов те же при каждом запуске
   и после возврата к фону «Карпы». На другом устройстве — свои карпы. */
const KOI_SEED_KEY = 'home-stock:koi-seed'

/** Зерно этого устройства; при первом запуске — случайное, и сразу сохраняется. */
export function readKoiSeed(): number {
  try {
    const saved = Number(localStorage.getItem(KOI_SEED_KEY))
    if (Number.isInteger(saved) && saved > 0) return saved
    const seed = 1 + Math.floor(Math.random() * 0xfffffffe)
    localStorage.setItem(KOI_SEED_KEY, String(seed))
    return seed
  } catch {
    // хранилище недоступно — стая своя до перезагрузки
    return 1 + Math.floor(Math.random() * 0xfffffffe)
  }
}
