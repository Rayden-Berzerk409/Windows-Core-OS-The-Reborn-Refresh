export const arubaAppIds = [
  'teams', 'whiteboard', 'connect', 'edge', 'powerpoint', 'word', 'excel',
  'powerbi', 'store', 'settings',
] as const

export type ArubaAppId = typeof arubaAppIds[number]
export type DocumentAppId = 'whiteboard' | 'word' | 'excel' | 'powerpoint'

/* WHITEBOARD: positions are in the space of the board, not of the screen */

export type BoardShape = 'rect' | 'ellipse' | 'arrow'
export const noteColors = ['yellow', 'aqua', 'pink', 'green', 'violet'] as const
export type NoteColor = typeof noteColors[number]

export type BoardItem =
  | {
      readonly kind: 'stroke'
      readonly id: string
      readonly highlighter: boolean
      readonly color: string
      readonly size: number
      /* x, y and pressure, one after another */
      readonly points: readonly number[]
    }
  | {
      readonly kind: 'shape'
      readonly id: string
      readonly shape: BoardShape
      readonly color: string
      readonly size: number
      readonly x: number
      readonly y: number
      readonly toX: number
      readonly toY: number
    }
  | {
      readonly kind: 'note'
      readonly id: string
      /* Without colour it is plain text on the board. */
      readonly color: NoteColor | null
      readonly x: number
      readonly y: number
      readonly text: string
    }

export type BoardBackground = 'plain' | 'grid' | 'dots'
export interface Board {
  readonly items: readonly BoardItem[]
  readonly background: BoardBackground
}

export interface Slide {
  readonly id: string
  readonly layout: 'title' | 'content' | 'columns'
  readonly title: string
  readonly body: string
  readonly second: string
}

export interface Deck { readonly theme: number; readonly slides: readonly Slide[] }

interface DocumentBase {
  readonly id: string
  readonly name: string
  readonly updatedAt: number
  /* Last copy kept in OneDrive. */
  readonly savedAt: number | null
}

export type ArubaDocument = DocumentBase & (
  | { readonly app: 'whiteboard'; readonly content: Board }
  | { readonly app: 'word'; readonly content: string }
  | { readonly app: 'excel'; readonly content: Readonly<Record<string, string>> }
  | { readonly app: 'powerpoint'; readonly content: Deck }
)

export type DocumentOf<A extends DocumentAppId> = Extract<ArubaDocument, { app: A }>

export const emptyBoard: Board = { items: [], background: 'dots' }
