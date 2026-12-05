import { useState } from 'react'
import { useT } from '@/shared/i18n'
import { currentInstallTarget } from '@/shared/lib/install/install'
import { Sheet, SheetActions } from '@/shared/ui'
import { InstallCard } from './InstallCard'

export function InstallSheet() {
  const t = useT()
  // null — приложение уже установлено, и совет сюда не ведёт.
  const [target] = useState(currentInstallTarget)

  return (
    <Sheet title={t('install.title')}>
      {target && <InstallCard target={target} place="sheet" />}
      <SheetActions closeLabel={t('common.done')} />
    </Sheet>
  )
}
