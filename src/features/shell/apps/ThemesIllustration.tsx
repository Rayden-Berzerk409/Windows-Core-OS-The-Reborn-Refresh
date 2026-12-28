import { shellAssets } from '../core/shell.assets'

const { light, dark, glow } = shellAssets.getStarted

const themes = [
  { id: 'light', laptop: light.laptop, thumb: light.thumb, y: 77 },
  { id: 'dark', laptop: dark.laptop, thumb: dark.thumb, y: 215.5 },
  { id: 'glow', laptop: glow.laptop, thumb: glow.thumb, y: 354 },
] as const

/* The pointer picks each theme in turn: it goes down in a curve to the second
   and third, and returns in a curve to the first. The outer group moves it
   up and down, the middle one bends the path and the inner one clicks. */
export function ThemesIllustration() {
  return (
    <svg className="x10-gs-themes" viewBox="0 0 806 628" aria-hidden="true">
      {themes.map(theme => <image key={theme.id} data-theme-layer={theme.id} href={theme.laptop} width="806" height="628" />)}
      {themes.map(theme => <g key={theme.id}>
        <image href={theme.thumb} x="7" y={Math.floor(theme.y)} width="168" height="127" />
        <rect data-theme-layer={theme.id} className="x10-gs-ring" data-ring={theme.id}
          x="5.5" y={theme.y - 1.5} width="171" height="129" rx="6" />
      </g>)}
      <g className="x10-gs-pointer-y"><g className="x10-gs-pointer-x"><g className="x10-gs-pointer">
        <path d="M0 0V46L10 38.5L16.5 53L27 48.5L20.5 34.5L36 34Z" />
      </g></g></g>
    </svg>
  )
}
