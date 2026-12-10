import type { ExperienceMode } from '../types/system.types'

export const installationStages = ['copying', 'preparing', 'features', 'updates', 'finishing'] as const
export type InstallationStage = typeof installationStages[number]
export type InstallationStageStatus = 'pending' | 'active' | 'completed'
const durations = { authentic: [9000, 59000, 6000, 6000, 4000], express: [1000, 5000, 1000, 1000, 1000] } as const

export function getInstallationProgress(mode: ExperienceMode, elapsedMs: number) {
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0
  let boundary = 0
  const stages = installationStages.map((id, index) => {
    const start = boundary
    boundary += durations[mode][index]
    const status: InstallationStageStatus = elapsed >= boundary ? 'completed' : elapsed >= start ? 'active' : 'pending'
    return { id, status, endsAtMs: boundary }
  })
  return { stages, totalMs: boundary, completed: elapsed >= boundary,
    nextBoundaryMs: stages.find(stage => stage.status === 'active')?.endsAtMs ?? null }
}
