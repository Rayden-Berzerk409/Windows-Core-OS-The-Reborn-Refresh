import type { Vec3 } from '../world/math'
import { shellIcon } from '../../shell/core/shell.assets'

/* Places where the visitor may stand. "camera" is their own room. */
export const placeIds = ['loft', 'workshop', 'oasis'] as const
export type PlaceId = typeof placeIds[number]
export type SpaceId = PlaceId | 'camera'

const pictures = import.meta.glob<string>('../../../assets/shells/oasis/places/*.webp', { eager: true, query: '?url', import: 'default' })
const shapes = import.meta.glob<string>('../../../assets/shells/oasis/holograms/*.webp', { eager: true, query: '?url', import: 'default' })
const files = import.meta.glob<string>('../../../assets/shells/oasis/icons/*.svg', { eager: true, query: '?url', import: 'default' })

export const placePicture = (id: PlaceId, variant: '' | '-small' | '-depth' | '-thumbnail' | '-blurred' = ''): string =>
  pictures[`../../../assets/shells/oasis/places/${id}${variant}.webp`]

export const hologramPicture = (id: string): string => shapes[`../../../assets/shells/oasis/holograms/${id}.webp`]

/* Its own icon, or the one it shares with Windows 10X. */
export const oasisIcon = (name: string): string =>
  files[`../../../assets/shells/oasis/icons/${name}.svg`] ?? shellIcon(name)

/* Main light of each place, for the holograms, and where a table waits. */
export const placeLight: Record<SpaceId, { readonly sun: Vec3; readonly color: Vec3; readonly table: Vec3 }> = {
  loft: { sun: [-.66, .5, -.4], color: [1.9, 1.35, .95], table: [.35, -1.155, -2.05] },
  workshop: { sun: [.15, .97, .2], color: [1.5, 1.55, 1.6], table: [0, -.742, -2] },
  oasis: { sun: [.55, .42, -.72], color: [.75, .85, 1.3], table: [.1, -1.62, -2.1] },
  camera: { sun: [.3, .85, .43], color: [1.5, 1.5, 1.5], table: [0, -.7, -1.8] },
}
