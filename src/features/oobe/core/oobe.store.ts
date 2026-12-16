
import { create } from 'zustand'

import { useSystemStore } from '../../../core/state/system.store'

import { regionalKeyboardDefaults } from '../../../core/regional/regional.defaults'

import type {
  RegionalFormat,
  KeyboardLayout,
} from '../../../core/regional'

import type {
  OOBEConfiguration,
  OOBESession,
} from './oobe.types'

import {
  resolveNextOOBEScreen,
} from './oobe-navigation'

/* ========================================
   WCOS OOBE Session Store
   ======================================== */

interface OOBEStore extends OOBESession {
  initializeSession: () => boolean
  selectRegion: (region: RegionalFormat) => void
  selectKeyboard: (layout: KeyboardLayout) => void
  addKeyboard: (layout: KeyboardLayout) => void
  removeKeyboard: (layout: KeyboardLayout) => void
  next: () => boolean
  back: () => boolean
  resetSession: () => void
}

function createConfiguration(): OOBEConfiguration {
  const { preferences } = useSystemStore.getState()

  return {
    displayLanguage: preferences.displayLanguage,
    regionalFormat: preferences.regionalFormat,
    keyboardLayout: preferences.keyboardLayout,
    additionalKeyboardLayouts: [],
    timeZone: preferences.timeZone,
    regionalFormatCustomized:
      preferences.regionalFormatCustomized,
    keyboardLayoutCustomized:
      preferences.keyboardLayoutCustomized,
  }
}

function createInitialSession(): OOBESession {
  return {
    status: 'idle',
    currentScreen: 'region',
    history: [],
    configuration: createConfiguration(),
  }
}

export const useOOBEStore = create<OOBEStore>()(
  (set, get) => ({
    ...createInitialSession(),

    /* SESSION LIFECYCLE */

    initializeSession: () => {
      const system = useSystemStore.getState()
      const shell = system.setupEdition.installationTarget

      if (
        system.phase !== 'oobe' ||
        !shell ||
        system.shells[shell] !== 'ready'
      ) {
        return false
      }

      if (get().status === 'active') {
        return true
      }

      set({
        ...createInitialSession(),
        status: 'active',
      })

      return true
    },

    /* REGIONAL CONFIGURATION */

    selectRegion: (region) =>
      set((state) => {
        if (state.status !== 'active') return state

        const configuration = state.configuration

        const keyboardLayout =
          configuration.keyboardLayoutCustomized
            ? configuration.keyboardLayout
            : regionalKeyboardDefaults[region]

        return {
          configuration: {
            ...configuration,
            regionalFormat: region,
            regionalFormatCustomized: true,
            keyboardLayout,
            additionalKeyboardLayouts:
              configuration.additionalKeyboardLayouts
                .filter((layout) => layout !== keyboardLayout),
          },
        }
      }),

    selectKeyboard: (layout) =>
      set((state) => {
        if (state.status !== 'active') return state

        return {
          configuration: {
            ...state.configuration,
            keyboardLayout: layout,
            keyboardLayoutCustomized: true,
            additionalKeyboardLayouts:
              state.configuration.additionalKeyboardLayouts
                .filter((item) => item !== layout),
          },
        }
      }),

    addKeyboard: (layout) =>
      set((state) => {
        if (state.status !== 'active') return state

        const configuration = state.configuration

        if (
          configuration.keyboardLayout === layout ||
          configuration.additionalKeyboardLayouts.includes(layout)
        ) {
          return state
        }

        return {
          configuration: {
            ...configuration,
            additionalKeyboardLayouts: [
              ...configuration.additionalKeyboardLayouts,
              layout,
            ],
          },
        }
      }),

    removeKeyboard: (layout) =>
      set((state) => {
        if (state.status !== 'active') return state

        return {
          configuration: {
            ...state.configuration,
            additionalKeyboardLayouts:
              state.configuration.additionalKeyboardLayouts
                .filter((item) => item !== layout),
          },
        }
      }),

    /* NAVIGATION */

    next: () => {
      const state = get()

      if (state.status !== 'active') {
        return false
      }

      const nextScreen = resolveNextOOBEScreen(
        state.currentScreen,
      )

      if (!nextScreen) {
        return false
      }

      set({
        currentScreen: nextScreen,
        history: [
          ...state.history,
          state.currentScreen,
        ],
      })

      return true
    },

    back: () => {
      const state = get()

      if (
        state.status !== 'active' ||
        state.history.length === 0
      ) {
        return false
      }

      const previousScreen =
        state.history[state.history.length - 1]

      set({
        currentScreen: previousScreen,
        history: state.history.slice(0, -1),
      })

      return true
    },

    /* DEVELOPMENT RESET */

    resetSession: () => {
      set(createInitialSession())
    },
  }),
)
