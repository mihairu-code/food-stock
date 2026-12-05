/** Открытый дом остаётся на своём месте, места других занимают они же в порядке черновика. */
export function withOthersInOrder(all: readonly string[], others: readonly string[]): string[] {
  const moved = new Set(others)
  let next = 0
  return all.map((id) => (moved.has(id) ? others[next++] : id))
}
