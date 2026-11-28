import { useQuery } from '@tanstack/react-query'
import { membersQuery, useHomeData } from '@/shared/api'
import { useLang } from '@/shared/i18n'
import { useAppearance } from '@/shared/lib/appearance'
import { APP_VERSION } from '@/shared/lib/appVersion'
import { useTipsEnabled } from '@/shared/lib/coach/tips'
import { TOUR_DONE, useTourStep } from '@/shared/lib/coach/tour'
import { currentDevice, describeSystem, isStandalone } from '@/shared/lib/device'
import { useSession } from '@/shared/session'
import { buildFeedbackContext } from './feedbackContext'

/** Снимок для отзыва — каким устройство и приложение были, когда открыли форму. */
export function useFeedbackContext() {
  const { lang, setting } = useLang()
  const appearance = useAppearance()
  const tips = useTipsEnabled()
  const tourStep = useTourStep()
  const { user, household } = useSession()
  const { sections, products, shoppingItems } = useHomeData()
  const members = useQuery(membersQuery(household.id)).data

  return buildFeedbackContext({
    version: APP_VERSION,
    lang,
    langSetting: setting,
    theme: appearance.theme,
    systemDark: window.matchMedia('(prefers-color-scheme: dark)').matches,
    accent: appearance.accent,
    colorSafe: appearance.colorSafe,
    dotPlace: appearance.dotPlace,
    minimal: appearance.minimal,
    appIcon: appearance.icon,
    tips,
    tourStep,
    tourDone: TOUR_DONE,
    device: currentDevice(),
    system: describeSystem(navigator.userAgent),
    standalone: isStandalone(),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    pixelRatio: window.devicePixelRatio,
    fontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    online: navigator.onLine,
    anonymous: user.isAnonymous,
    sections: sections.length,
    products: products.length,
    shoppingItems: shoppingItems.length,
    members: members?.length ?? null,
  })
}
