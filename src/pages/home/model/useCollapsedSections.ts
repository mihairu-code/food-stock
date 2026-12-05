import { useCallback } from 'react'
import type { Section } from '@/shared/api'
import { createStore, useStore } from '@/shared/lib/store'
import { readStoredJson, writeStored } from '@/shared/lib/storage'
import { useSession } from '@/shared/session'

const KEY = 'home-stock:collapsed-sections'

function readCollapsed(): string[] {
  const saved = readStoredJson(KEY)
  return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
}

/** existing — разделы, которые сейчас есть; null — проверить нельзя (домов несколько). */
export function toggleCollapsed(
  current: readonly string[],
  sectionId: string,
  existing: ReadonlySet<string> | null,
): string[] {
  const toggled = current.includes(sectionId) ? current.filter((id) => id !== sectionId) : [...current, sectionId]
  return existing ? toggled.filter((id) => existing.has(id)) : toggled
}

/** Свёрнутые разделы знает и доска, и обучение. */
const collapsed = createStore<readonly string[]>(readCollapsed())

export const useCollapsedIds = () => useStore(collapsed)

/** Окно обучения или совета встаёт на продукт внутри раздела. */
export function expandSection(sectionId: string): void {
  const current = collapsed.get()
  if (!current.includes(sectionId)) return
  const next = current.filter((id) => id !== sectionId)
  collapsed.set(next)
  writeStored(KEY, JSON.stringify(next))
}

/** Список один на все дома устройства: id исчезнувших разделов убираются, только когда дом один. */
export function useCollapsedSections(sections: readonly Section[]) {
  const singleHome = useSession().memberships.length === 1
  const ids = useStore(collapsed)

  const toggle = useCallback(
    (sectionId: string) => {
      const next = toggleCollapsed(collapsed.get(), sectionId, singleHome ? new Set(sections.map(({ id }) => id)) : null)
      collapsed.set(next)
      writeStored(KEY, JSON.stringify(next))
    },
    [sections, singleHome],
  )

  return { ids, toggle }
}
