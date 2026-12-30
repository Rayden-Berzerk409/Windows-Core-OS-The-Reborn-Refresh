import { defaultStorageProfileId } from '../storage'
import type { SetupStorageState } from '../types/system.types'
import type { SetupActivationState, ShellActivationState } from '../types/system.types'


import type {
  SetupEditionState,
  SetupErrorState,
  ShellId,
  ShellStatus,
  UserPreferences,
} from '../types/system.types'

import {
  detectRegionalPreferences,
} from '../regional'

import type { SetupInstallationState } from '../types/system.types'

/* DEFAULT USER PREFERENCES */

export const defaultPreferences: UserPreferences = {
  theme: 'dark',

  accentColor: '#0078D4',

  graphicsQuality: 'full',

  adaptiveRendering: false,

  transparency: true,

  motion: 'system',

  textScale: 100,

  experienceMode: 'authentic',
  oemProfile: 'dynabook',
  dellLogoVariant: 'white',
  accountPicture: null,
  userName: '',

  ...detectRegionalPreferences(),
}

/* INITIAL SHELL AVAILABILITY */

export const defaultShells:
  Record<ShellId, ShellStatus> = {
    'windows-10x': 'unavailable',
    aruba: 'unavailable',
    scarlett: 'unavailable',
    oasis: 'unavailable',
    kiosk: 'unavailable',
  }

/* INITIAL ACTIVATION STATE */

export const defaultSetupActivation: SetupActivationState = {
  status: 'idle',
}

export const defaultShellActivation: ShellActivationState = {
  'windows-10x': 'unactivated',
  aruba: 'unactivated',
  scarlett: 'unactivated',
  oasis: 'unactivated',
  kiosk: 'unactivated',
}

/* INITIAL EDITION SELECTION */
export const defaultSetupEdition: SetupEditionState = {
  selectedShell: 'windows-10x',
  installationTarget: null,
}

export const defaultSetupInstallation:
  SetupInstallationState = {
    selectedType: null,
    confirmedType: null,
  }

/* INITIAL SETUP ERROR */
export const defaultSetupError: SetupErrorState = {
  status: 'idle',
}

export const defaultSetupStorage: SetupStorageState = { status: 'idle', profileId: defaultStorageProfileId }
