/**
 * Все дома в новом порядке после перестановки в меню: открытый дом остаётся на своём месте,
 * а места других домов занимают они же, но в порядке черновика.
 */
export function withOthersInOrder(all: readonly string[], others: readonly string[]): string[] {
  const moved = new Set(others)
  let next = 0
  return all.map((id) => (moved.has(id) ? others[next++] : id))
}
