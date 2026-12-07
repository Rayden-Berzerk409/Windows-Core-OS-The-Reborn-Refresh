
import {
  i18n,
  i18nReady,
} from '../i18n'

import {
  useSystemStore,
} from '../state/system.store'

/* ========================================
   WCOS Global Regional Services
   ======================================== */

let initialized = false

export function initializeRegionalServices() {
  if (initialized) {
    return
  }

  initialized = true

  async function synchronizeLanguage() {
    await i18nReady

    const language =
      useSystemStore.getState()
        .preferences.displayLanguage

    if (i18n.language !== language) {
      await i18n.changeLanguage(language)
    }

    if (typeof document !== 'undefined') {
      document.documentElement.lang =
        i18n.language

      document.documentElement.dir =
        i18n.dir(i18n.language)
    }
  }

  function applyLanguage() {
    void synchronizeLanguage().catch(
      (error: unknown) => {
        console.error(
          '[WCOS Regional Services] Language synchronization failed:',
          error
        )
      }
    )
  }

  useSystemStore.subscribe(
    (state, previousState) => {
      if (
        state.preferences.displayLanguage !==
        previousState.preferences.displayLanguage
      ) {
        applyLanguage()
      }
    }
  )

  applyLanguage()
}
