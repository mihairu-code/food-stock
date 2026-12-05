import { memberInitial } from '@/entities/member'
import type { Member } from '@/shared/api'
import type { MessageKey } from '@/shared/i18n'

/** null — «Дом»: там заголовок — название самого дома. */
export function titleKey(pathname: string): MessageKey | null {
  if (pathname.startsWith('/shopping')) return 'nav.shopping'
  if (pathname.startsWith('/settings')) return 'nav.settings'
  return null
}

/** «А+М» — первые два участника с именами. */
export function memberInitials(members: Member[]): string {
  return members
    .filter((member) => member.display_name)
    .slice(0, 2)
    .map(memberInitial)
    .filter(Boolean)
    .join('+')
}
