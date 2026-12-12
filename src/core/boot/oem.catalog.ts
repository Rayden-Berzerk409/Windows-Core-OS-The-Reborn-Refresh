import type { OEMProfileId } from './boot.types'
export const oemCatalog: Record<OEMProfileId, string> = {
  dynabook: 'dynabook', hp: 'HP', lenovo: 'Lenovo', asus: 'ASUS', acer: 'acer',
  dell: 'DELL', msi: 'MSI', surface: 'Surface', 'generic-wcos': 'Windows Core OS',
}
// Width of the SVG canvas at a 1080px viewport height. Optical tuning is local.
export const oemWidths: Record<OEMProfileId, number> = {
  dynabook: 520,
  hp: 220,
  lenovo: 420,
  asus: 480,
  acer: 420,
  dell: 230,
  msi: 680,
  surface: 200,
  'generic-wcos': 200,
}


