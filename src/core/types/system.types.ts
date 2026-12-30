import type { OEMProfileId, DellLogoVariant } from '../boot/boot.types'
import type { StorageProfileId, StorageTopology, InstallationStorageTarget } from '../storage'
import type { SetupErrorId } from '../setup-errors'
import type { InstallationType } from '../installation/installation.types'
import type {
  ActivationStatus,
  LicenseEntitlement,
  ProductKeyValidationError,
} from '../licensing/licensing.types'

import type {
  RegionalPreferences,
} from '../regional'
/* ==================================================
   WINDOWS CORE OS — THE REBORN: REFRESH
   Global System Types v1.0
   ================================================== */

/* SYSTEM LIFECYCLE */

export type SystemPhase =
  | 'experience-configuration'
  | 'setup'
  | 'boot'
  | 'device-preparation'
  | 'oobe'
  | 'shell-startup'
  | 'shell-welcome'
  | 'lockscreen'
  | 'signin'
  | 'desktop'
  | 'recovery'
  | 'firmware'
  | 'shutdown'
  | 'restart'
  | 'shell-transition'
  | 'ending'

/* SHELL EXPERIENCES */

export type ShellId =
  | 'windows-10x'
  | 'aruba'
  | 'scarlett'
  | 'oasis'
  | 'kiosk'

export type ShellStatus =
  | 'unavailable'
  | 'staged'
  | 'downloading'
  | 'provisioning'
  | 'ready'
  | 'active'

/* PERSONALIZATION */

export type ThemePreference =
  | 'light'
  | 'dark'
  | 'system'

export type GraphicsQuality =
  | 'full'
  | 'balanced'
  | 'performance'

/* ACCESSIBILITY */

export type MotionPreference =
  | 'system'
  | 'full'
  | 'reduced'

export type TextScale =
  | 100
  | 125
  | 150
  | 175
  | 200

/* EXPERIENCE PROFILES */

export type ExperienceMode =
  | 'authentic'
  | 'express'

/* USER PREFERENCES */

export interface UserPreferences
  extends RegionalPreferences{
  theme: ThemePreference
  accentColor: string
  graphicsQuality: GraphicsQuality
  adaptiveRendering: boolean
  transparency: boolean
  motion: MotionPreference
  textScale: TextScale
  experienceMode: ExperienceMode
  oemProfile: OEMProfileId
  dellLogoVariant: DellLogoVariant
  /* Data URL kept in this browser; null shows the default picture. */
  accountPicture: string | null
  /* The name of the visitor; empty uses a neutral one. */
  userName: string
}

/* WCOS LICENSING & ACTIVATION */

export type SetupActivationState =
  | { status: 'idle' | 'validating' | 'skipped' }
  | { status: 'accepted'; license: LicenseEntitlement }
  | { status: 'invalid'; error: ProductKeyValidationError }

export type ShellActivationState = Record<ShellId, ActivationStatus>

/* SETUP EDITION SELECTION */
export interface SetupEditionState {
  selectedShell: ShellId
  installationTarget: ShellId | null
}

/* SETUP INSTALLATION TYPE */
export interface SetupInstallationState {
  selectedType: InstallationType | null
  confirmedType: InstallationType | null
}

/* SETUP ERROR STATE */
export type SetupErrorState =
  | { status: 'idle' }
  | { status: 'active'; errorId: SetupErrorId }

/* SETUP STORAGE SESSION */
export interface StorageSelection {
  readonly diskId: string
  readonly regionId: string
}
export interface ConfirmedStorageDestination {
  readonly shellId: ShellId
  readonly target: InstallationStorageTarget
  readonly availableSectors: number
  readonly recommendedSatisfied: boolean
}
export type SetupStorageState =
  | { readonly status: 'idle'; readonly profileId: StorageProfileId }
  | { readonly status: 'ready'; readonly profileId: StorageProfileId;
      readonly topology: StorageTopology; readonly selection: StorageSelection | null;
      readonly confirmedDestination: ConfirmedStorageDestination | null }
export type StorageSessionError = 'storage-session-unavailable' | 'storage-selection-required'
export type StorageSessionRejection = { readonly success: false; readonly error: StorageSessionError }
