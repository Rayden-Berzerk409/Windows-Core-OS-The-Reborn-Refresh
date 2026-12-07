
import { useEffect } from 'react'

import { useSystemStore } from '../state/system.store'

import { useSystemAccessibility } from
  '../../design-system/accessibility/useSystemAccessibility'

export function useSystemEnvironment() {
  const preferences = useSystemStore(
    (state) => state.preferences,
  )

  const accessibility = useSystemAccessibility()

  /* RESOLVE THEME */

  const effectiveTheme =
    preferences.theme === 'system'
      ? accessibility.prefersDarkMode
        ? 'dark'
        : 'light'
      : preferences.theme

  /* RESOLVE MOTION */

  const reducedMotion =
    preferences.motion === 'reduced' ||
    (
      preferences.motion === 'system' &&
      accessibility.prefersReducedMotion
    )

  /* RESOLVE TRANSPARENCY */

  const effectiveTransparency =
    preferences.transparency &&
    !accessibility.prefersReducedTransparency

  /* APPLY SYSTEM ENVIRONMENT */

  useEffect(() => {
    const root = document.documentElement

    root.dataset.theme = effectiveTheme

    root.dataset.quality =
      preferences.graphicsQuality

    root.dataset.motion =
      reducedMotion ? 'reduced' : 'full'

    root.dataset.transparency =
      effectiveTransparency
        ? 'enabled'
        : 'disabled'

    root.dataset.textScale =
      String(preferences.textScale)

    root.style.setProperty(
      '--wcos-user-accent',
      preferences.accentColor,
    )
  }, [
    effectiveTheme,
    reducedMotion,
    effectiveTransparency,
    preferences.graphicsQuality,
    preferences.textScale,
    preferences.accentColor,
  ])

  return {
  effectiveTheme,
  reducedMotion,
  effectiveTransparency,

  /* Language & Regional Environment */

  displayLanguage:
    preferences.displayLanguage,

  regionalFormat:
    preferences.regionalFormat,

  keyboardLayout:
    preferences.keyboardLayout,

  timeZone:
    preferences.timeZone,
}
}
