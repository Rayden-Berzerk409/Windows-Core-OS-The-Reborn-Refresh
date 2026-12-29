export const oemProfileIds = ['dynabook', 'hp', 'lenovo', 'asus', 'acer', 'dell', 'msi', 'surface', 'generic-wcos'] as const
export type OEMProfileId = typeof oemProfileIds[number]
export type DellLogoVariant = 'white' | 'blue'
export type BootContext =
  | 'installation-media'
  | 'installed-system'
  | 'first-experience'
  | 'oobe-restart'
export type BootRestartReason = 'bypass-nro' | 'device-name' | 'console-update'

export type BootSession = Readonly<{
  context: BootContext
  mode: 'authentic' | 'express'
  oem: OEMProfileId
  dellLogoVariant: DellLogoVariant
  restartReason?: BootRestartReason
}>
export function isOEMProfileId(value: unknown): value is OEMProfileId {
  return typeof value === 'string' && oemProfileIds.some(id => id === value)
}
