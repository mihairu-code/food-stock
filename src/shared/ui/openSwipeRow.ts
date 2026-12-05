/** Строка с открытыми кнопками свайпа во всём приложении одна: открывая другую, прежнюю закрываем. */
let openRow: { owner: object; close: () => void } | null = null

export const openSwipeRow = {
  claim(owner: object, close: () => void): void {
    if (openRow && openRow.owner !== owner) openRow.close()
    openRow = { owner, close }
  },
  release(owner: object): void {
    if (openRow?.owner === owner) openRow = null
  },
  closeIfOpen(owner: object): void {
    if (openRow?.owner === owner) openRow.close()
  },
}
