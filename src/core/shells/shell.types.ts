
import type {
  ShellId,
} from '../types/system.types'

/* ========================================
   WCOS — Shell Metadata Types
   ======================================== */

export type ShellExperienceCategory =
  | 'personal-computing'
  | 'interactive-collaboration'
  | 'gaming'
  | 'mixed-reality'
  | 'dedicated-device'

export type ShellArchitecture =
  | 'x64'
  | 'arm64'
  | 'x86'

export type ShellIconId =
  | 'desktop'
  | 'board'
  | 'games'
  | 'mixed-reality'
  | 'tablet'

export interface ShellMetadata {
  readonly id: ShellId

  readonly name: string

  readonly shortName: string

  readonly category: ShellExperienceCategory

  readonly architecture: ShellArchitecture

  readonly icon: ShellIconId

  readonly descriptionKey: string

  readonly displayOrder: number
}
