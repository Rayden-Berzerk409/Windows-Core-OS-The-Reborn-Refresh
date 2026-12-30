/* ========================================
   WCOS Credits
   Slides 89 to 94 of the concept of 2023, and
   the pages of this version
   ======================================== */

export interface Scene {
  readonly id: string
  /* Groups of the page. Each one is a heading and its lines. */
  readonly groups: readonly string[]
  readonly year?: string
}

export const scenes: readonly Scene[] = [
  { id: 'brand', groups: ['author'] },
  { id: 'made', year: '2023', groups: ['tool', 'programs', 'sites'] },
  { id: 'numbers', year: '2023', groups: ['slides', 'time', 'animations'] },
  { id: 'computer', year: '2023', groups: ['computer'] },
  { id: 'refresh', year: '2026', groups: ['refresh', 'help'] },
  { id: 'tools', year: '2026', groups: ['technology', 'software', 'web'] },
  { id: 'contents', year: '2026', groups: ['shells', 'games', 'languages'] },
  { id: 'computers', year: '2026', groups: ['laptop', 'desktop'] },
  { id: 'notice', groups: ['notice'] },
  { id: 'thanks', groups: ['thanks', 'signature'] },
]

/* The signature lasts five seconds, and it is written before the fourth. */
export const AUTHOR = 3900
export const BRAND = 8600

/* Times of the presentation: half a second for each line and four more to
   read the page before the next one. */
export const LINE = 620
export const HOLD = 4000
export const FADE = 700
