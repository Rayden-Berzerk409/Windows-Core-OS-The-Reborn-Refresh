/* ========================================
   WCOS Virtual User Account
   Kept in memory only, never persisted
   ======================================== */

export type OnlineAccountKind = 'microsoft' | 'work'

export type UserAccount =
  | {
      readonly kind: OnlineAccountKind
      readonly displayName: string
      readonly email: string
      readonly pin: string | null
    }
  | {
      readonly kind: 'local'
      readonly displayName: string
      readonly password: string | null
    }

export const privacySettingIds = [
  'location',
  'find-device',
  'diagnostics',
  'inking-typing',
  'tailored-experiences',
  'advertising-id',
] as const

export type PrivacySettingId = typeof privacySettingIds[number]
export type PrivacySettings = Readonly<Record<PrivacySettingId, boolean>>

/* The 2023 concept showed every setting turned off. */
export const defaultPrivacySettings: PrivacySettings = {
  location: false,
  'find-device': false,
  diagnostics: false,
  'inking-typing': false,
  'tailored-experiences': false,
  'advertising-id': false,
}
