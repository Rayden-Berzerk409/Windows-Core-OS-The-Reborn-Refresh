import type { OEMProfileId } from './boot.types'
export const oemCatalog: Record<OEMProfileId, string> = {
  dynabook: 'dynabook', hp: 'HP', lenovo: 'Lenovo', asus: 'ASUS', acer: 'acer',
  dell: 'DELL', msi: 'MSI', surface: 'Surface', 'generic-wcos': 'Windows Core OS',
}
