const pictures = import.meta.glob<string>(
  '../../../assets/shells/scarlett/wallpapers/*.webp',
  { eager: true, query: '?url', import: 'default' },
)

export const backgroundIds = ['impulse', 'emerald', 'carbon', 'pulse'] as const
export type BackgroundId = typeof backgroundIds[number]
export const background = (id: BackgroundId, variant: '' | '-blurred' | '-thumbnail' = '') =>
  pictures[`../../../assets/shells/scarlett/wallpapers/${id}${variant}.webp`]

/* This one also moves. */
export const isAnimated = (id: BackgroundId) => id === 'impulse'

/* Fictional games: the first two can be played, the rest are only shown. */
export const gameIds = ['circuit', 'orbit', 'tide', 'forest', 'blocks', 'signal', 'skate'] as const
export type GameId = typeof gameIds[number]
export const isGame = (id: string): id is GameId => (gameIds as readonly string[]).includes(id)
export const isPlayable = (id: GameId): id is 'circuit' | 'orbit' => id === 'circuit' || id === 'orbit'
export const gameSize: Record<GameId, number> = { circuit: 1.4, orbit: .8, tide: 62.3, forest: 28.9, blocks: 6.1, signal: 88.4, skate: 41.7 }

export const appIds = ['library', 'gamepass', 'store', 'settings', 'achievements', 'edge', 'experiences'] as const
export type AppId = typeof appIds[number]
export const isApp = (id: string): id is AppId => (appIds as readonly string[]).includes(id)

export const achievements = {
  welcome: 5, controller: 10, style: 10, explorer: 15,
  racer: 20, champion: 50, pilot: 20, ace: 50,
} as const
export type AchievementId = keyof typeof achievements
export const achievementIds = Object.keys(achievements) as AchievementId[]
export const achievementsOf: Partial<Record<GameId, readonly AchievementId[]>> = {
  circuit: ['racer', 'champion'], orbit: ['pilot', 'ace'],
}

export const friends = [
  { tag: 'AuraNova', game: 'circuit', color: '#d9487d' },
  { tag: 'LinPixel', game: 'blocks', color: '#3a7bd5' },
  { tag: 'TomRey88', game: null, color: '#c77a1c' },
  { tag: 'MintFox', game: null, color: '#2a9d74' },
] as const
