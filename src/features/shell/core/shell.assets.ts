import startupVideo from '../../../assets/shells/windows-10x/Startup.mp4'
import startupSound from '../../../assets/shells/windows-10x/Startup-Sound.mp3'
import laptopDark from '../../../assets/shells/windows-10x/get-started/laptop-dark.webp'
import laptopLight from '../../../assets/shells/windows-10x/get-started/laptop-light.webp'
import themeDark from '../../../assets/shells/windows-10x/get-started/theme-dark.webp'
import themeGlow from '../../../assets/shells/windows-10x/get-started/theme-glow.webp'
import themeLight from '../../../assets/shells/windows-10x/get-started/theme-light.webp'
import thumbDark from '../../../assets/shells/windows-10x/get-started/thumb-dark.webp'
import thumbGlow from '../../../assets/shells/windows-10x/get-started/thumb-glow.webp'
import thumbLight from '../../../assets/shells/windows-10x/get-started/thumb-light.webp'
import updateCloud from '../../../assets/shells/windows-10x/get-started/update.webp'
import wallpaper from '../../../assets/shells/windows-10x/Wallpaper.webp'
import blurredWallpaper from '../../../assets/shells/windows-10x/Wallpaper-Blurred.webp'
import wallpaperThumbnail from '../../../assets/shells/windows-10x/Wallpaper-Thumbnail.webp'

const files = import.meta.glob<string>(
  '../../../assets/shells/windows-10x/icons/*',
  { eager: true, query: '?url', import: 'default' },
)

const icons: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')),
    url,
  ]),
)

export function shellIcon(name: string): string {
  return icons[name] ?? icons.file
}

export const shellAssets = {
  startupVideo, startupSound, wallpaper, blurredWallpaper,
  wallpaperThumbnail,
  getStarted: {
    laptop: { light: laptopLight, dark: laptopDark },
    update: updateCloud,
    light: { laptop: themeLight, thumb: thumbLight },
    dark: { laptop: themeDark, thumb: thumbDark },
    glow: { laptop: themeGlow, thumb: thumbGlow },
  },
} as const
