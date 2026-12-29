/* Apps that a board can show on its own when it starts. */
export const startupAppIds = ['device', 'edge', 'github', 'mnist'] as const
export type StartupAppId = typeof startupAppIds[number]

export const kioskAppIds = ['device', 'edge', 'github', 'mnist', 'update'] as const
export type KioskAppId = typeof kioskAppIds[number]

/* Pages of the default app of the device. */
export const devicePages = ['home', 'apps', 'console', 'learn', 'settings'] as const
export type DevicePage = typeof devicePages[number]

export type DiagnosticLevel = 'basic' | 'full'
export type LogLevel = 'info' | 'warning' | 'error'

export interface PerformanceSample {
  readonly at: number
  /* Percentages, and kilobytes per second. */
  readonly cpu: number
  readonly memory: number
  readonly received: number
  readonly sent: number
}

export interface DeviceLog {
  readonly id: number
  readonly at: number
  readonly level: LogLevel
  readonly source: string
  readonly text: string
}

export interface DeviceProcess {
  readonly pid: number
  readonly name: string
  readonly user: string
  readonly cpu: number
  readonly megabytes: number
  readonly app: KioskAppId | null
}

export interface DeviceFile {
  readonly name: string
  readonly text: string
  readonly at: number
}

export type UpdateStage = 'idle' | 'searching' | 'available' | 'downloading' | 'installing' | 'restart'

export interface UpdateItem {
  readonly id: string
  readonly megabytes: number
}

export interface UpdateState {
  readonly stage: UpdateStage
  readonly progress: number
  readonly items: readonly UpdateItem[]
  readonly checkedAt: number | null
  readonly history: readonly (UpdateItem & { readonly at: number })[]
}
