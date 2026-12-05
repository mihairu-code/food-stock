import { useDeferredValue, useMemo, useState } from 'react'
import { useLang } from '@/shared/i18n'
import { suggestEmojis } from './emojiSuggest'

const SUGGESTIONS = 5

/** Пока иконку не выбрали сами, подставляется уверенное совпадение; ручной выбор (и «без иконки») главнее. */
export function useSuggestedEmoji(name: string, savedIcon: string | null = null) {
  // null — иконку не трогали; '' — намеренно убрали.
  const [manual, setManual] = useState<string | null>(savedIcon)
  const { lang } = useLang()
  const deferredName = useDeferredValue(name)
  const { options, best } = useMemo(() => suggestEmojis(deferredName, { lang, limit: SUGGESTIONS }), [deferredName, lang])
  return { icon: manual ?? best ?? '', setIcon: setManual, options }
}
