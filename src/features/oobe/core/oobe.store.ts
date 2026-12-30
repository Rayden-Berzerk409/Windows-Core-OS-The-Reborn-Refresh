
import { create } from 'zustand'

import { useSystemStore } from '../../../core/state/system.store'

import { regionalKeyboardDefaults } from '../../../core/regional/regional.defaults'

import type {
  RegionalFormat,
  KeyboardLayout,
} from '../../../core/regional'

import { identityOf, localNameOf } from '../../../core/account'

import {
  optionalStepsOf,
  type OOBEAccountDraft,
  type OOBEConfiguration,
  type OOBEServiceChoices,
  type OOBESession,
  type OptionalStepId,
} from './oobe.types'

import {
  isFinalOOBEScreen,
  isTransientOOBEScreen,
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
  setOffline: (offline: boolean) => void
  setAccountDraft: (draft: Partial<OOBEAccountDraft>) => void
  setServices: (choices: Partial<OOBEServiceChoices>) => void
  setOptionalSteps: (steps: readonly OptionalStepId[]) => void
  next: () => boolean
  back: () => boolean
  completeSession: () => boolean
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
  const { setupEdition, preferences: { userName, displayLanguage } } = useSystemStore.getState()
  const shell = setupEdition.installationTarget

  return {
    status: 'idle',
    offline: false,
    // Boards and consoles only offer the steps of a personal computer.
    optionalSteps: shell && optionalStepsOf[shell] ? [] : null,
    currentScreen: 'region',
    history: [],
    configuration: createConfiguration(),
    account: {
      kind: 'microsoft',
      identity: identityOf(userName, displayLanguage),
      localName: localNameOf(userName),
    },
    services: {
      backup: 0,
      interests: [],
      phoneLinked: false,
      oneDriveBackup: false,
      edgeImport: false,
    },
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

      if (get().status === 'active' || get().status === 'completed') {
        return true
      }

      const session = createInitialSession()
      const resume = system.oobeResume

      set({
        ...session,
        status: 'active',
        ...(resume && resume.point !== 'start' && {
          // Only the online route restarts at these points.
          currentScreen: resolveNextOOBEScreen(
            resume.point === 'after-console-update' ? 'updates' : 'device-name',
            { shell, offline: false },
          ) ?? 'usage-type',
          configuration: {
            ...session.configuration,
            additionalKeyboardLayouts: [
              ...resume.additionalKeyboardLayouts,
            ],
          },
        }),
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

    setOffline: (offline) => set({ offline }),

    /* ACCOUNT DRAFT */

    setAccountDraft: (draft) =>
      set((state) => ({
        account: { ...state.account, ...draft },
      })),

    setServices: (choices) =>
      set((state) => ({
        services: { ...state.services, ...choices },
      })),

    setOptionalSteps: (steps) =>
      set((state) => state.optionalSteps ? { optionalSteps: steps } : state),

    /* NAVIGATION */

    next: () => {
      const state = get()

      if (state.status !== 'active') {
        return false
      }

      const nextScreen = resolveNextOOBEScreen(
        state.currentScreen,
        {
          shell: useSystemStore.getState().setupEdition.installationTarget,
          offline: state.offline,
          work: state.account.kind === 'work',
          newDevice: state.services.backup === null,
          optionalSteps: state.optionalSteps,
        },
      )

      if (!nextScreen) {
        return false
      }

      set({
        currentScreen: nextScreen,
        history: isFinalOOBEScreen(
          state.currentScreen,
          state.offline,
        )
          ? []
          : isTransientOOBEScreen(state.currentScreen)
          ? state.history
          : [...state.history, state.currentScreen],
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

    /* Final cinematic handover. Keep the session intact until shell startup. */
    completeSession: () => {
      const state = get()
      if (
        useSystemStore.getState().phase !== 'oobe' ||
        state.status !== 'active' ||
        state.currentScreen !== 'checkpoint'
      ) return false

      set({ status: 'completed', history: [] })
      return true
    },

    /* DEVELOPMENT RESET */

    resetSession: () => {
      set(createInitialSession())
    },
  }),
)
