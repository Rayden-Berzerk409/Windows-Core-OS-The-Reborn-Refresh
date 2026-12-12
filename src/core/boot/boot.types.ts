export const oemProfileIds = ['dynabook', 'hp', 'lenovo', 'asus', 'acer', 'dell', 'msi', 'surface', 'generic-wcos'] as const
export type OEMProfileId = typeof oemProfileIds[number]
export type DellLogoVariant = 'white' | 'blue'
export type BootContext = 'installation-media' | 'installed-system' | 'first-experience'
export type BootSession = Readonly<{
  context: BootContext
  mode: 'authentic' | 'express'
  oem: OEMProfileId
  dellLogoVariant: DellLogoVariant
}>
export function isOEMProfileId(value: unknown): value is OEMProfileId {
  return typeof value === 'string' && oemProfileIds.some(id => id === value)
}
