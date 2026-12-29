import { shellIcon } from '../../shell/core/shell.assets'

export { default as kioskStartupSound } from '../../../assets/shells/kiosk/Startup-Sound.mp3'

export const kioskWallpaperIds = ['cloud', 'lattice', 'parts', 'vault', 'neon', 'trace', 'graphite', 'solder'] as const
export type KioskWallpaperId = typeof kioskWallpaperIds[number]

const pictures = import.meta.glob<string>(
  '../../../assets/shells/kiosk/wallpapers/*.webp',
  { eager: true, query: '?url', import: 'default' },
)

const files = import.meta.glob<string>(
  '../../../assets/shells/kiosk/icons/*.svg',
  { eager: true, query: '?url', import: 'default' },
)

export const kioskWallpaper = (id: KioskWallpaperId, variant: '' | '-blurred' | '-thumbnail' = ''): string =>
  pictures[`../../../assets/shells/kiosk/wallpapers/${id}${variant}.webp`]

/* Its own icon, or the one it shares with Windows 10X. */
export const kioskIcon = (name: string): string =>
  files[`../../../assets/shells/kiosk/icons/${name}.svg`] ?? shellIcon(name)
