
import logoWhite from './branding/wcos-logo-white.svg'
import logoBlack from './branding/wcos-logo-black.svg'

import symbolBlue from './branding/wcos-symbol-blue.svg'
import symbolWhite from './branding/wcos-symbol-white.svg'
import symbolBlack from './branding/wcos-symbol-black.svg'

import wallpaperFull from './wallpapers/WCOS_Setup_Wallpaper_Full.webp'
import wallpaperBalanced from './wallpapers/WCOS_Setup_Wallpaper_Balanced.webp'
import wallpaperPerformance from './wallpapers/WCOS_Setup_Wallpaper_Performance.webp'

import branding10X from './wallpapers/setup-branding-10x.webp'

import setupIcon from './icons/system/windows-setup.png'

export const setupAssets = {
  branding: {
    logoWhite,
    logoBlack,
    symbolBlue,
    symbolWhite,
    symbolBlack,
  },

  wallpapers: {
    full: wallpaperFull,
    balanced: wallpaperBalanced,
    performance: wallpaperPerformance,
  },

  shellBackgrounds: {
    windows10x: `url("${branding10X}")`,

    aruba:
      'linear-gradient(35deg, #94D5DA, #477D8E, #163C59)',

    scarlett:
      'linear-gradient(35deg, #74C947, #107C10, #081C0A)',

    oasis:
      'linear-gradient(35deg, #C3B0FF, #8262C5, #171D50)',

    kiosk:
      'linear-gradient(35deg, #A6C4DA, #5685AC, #142F45)',
  },

  icons: {
    setup: setupIcon,
  },
} as const

export type SetupRenderingProfile =
  keyof typeof setupAssets.wallpapers

export type SetupShellIdentity =
  keyof typeof setupAssets.shellBackgrounds
