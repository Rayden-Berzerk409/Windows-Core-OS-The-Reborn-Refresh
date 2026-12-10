
import { useSyncExternalStore } from 'react'

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (callback) => {
      const mediaQuery = window.matchMedia(query)

      mediaQuery.addEventListener('change', callback)

      return () => {
        mediaQuery.removeEventListener(
          'change',
          callback,
        )
      }
    },

    () => window.matchMedia(query).matches,

    () => false,
  )
}

export function useSystemAccessibility() {
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
  )

  const forcedColors = useMediaQuery(
    '(forced-colors: active)',
  )

  const prefersDarkMode = useMediaQuery(
    '(prefers-color-scheme: dark)',
  )

  const prefersReducedTransparency = useMediaQuery(
    '(prefers-reduced-transparency: reduce)',
  )

  return {
    prefersReducedMotion,
    forcedColors,
    prefersDarkMode,
    prefersReducedTransparency,
  }
}
