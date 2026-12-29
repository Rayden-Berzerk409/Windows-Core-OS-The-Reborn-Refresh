import { shellIcon } from '../../shell/core/shell.assets'

/* The first one is the one the room starts with. */
export const wallpaperIds = ['wave', 'reef', 'fold', 'paper'] as const
export type WallpaperId = typeof wallpaperIds[number]

const pictures = import.meta.glob<string>(
  '../../../assets/shells/aruba/wallpapers/*.webp',
  { eager: true, query: '?url', import: 'default' },
)

const files = import.meta.glob<string>(
  '../../../assets/shells/aruba/icons/*.svg',
  { eager: true, query: '?url', import: 'default' },
)

export const arubaWallpaper = (id: WallpaperId, variant: '' | '-blurred' | '-thumbnail' = ''): string =>
  pictures[`../../../assets/shells/aruba/wallpapers/${id}${variant}.webp`]

/* Its own icon, or the one it shares with Windows 10X. */
export const arubaIcon = (name: string): string =>
  files[`../../../assets/shells/aruba/icons/${name}.svg`] ?? shellIcon(name)
