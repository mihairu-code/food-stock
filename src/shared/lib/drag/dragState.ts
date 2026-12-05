/** Флаг для жестов, которые делят палец с перетаскиванием (свайп): строкам не нужно перерисовываться ради него. */
let active = false

export function setDragActive(next: boolean): void {
  active = next
}

export const isDragActive = (): boolean => active
