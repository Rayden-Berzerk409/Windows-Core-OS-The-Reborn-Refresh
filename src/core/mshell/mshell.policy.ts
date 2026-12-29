import type { ShellId, ShellStatus, SystemPhase } from '../types/system.types'

export const mshellIds = ['windows-10x', 'aruba', 'scarlett', 'oasis', 'kiosk'] as const satisfies readonly ShellId[]
export const mshellNames: Record<ShellId, string> = {
  'windows-10x': 'Windows 10X', aruba: 'Aruba', scarlett: 'Scarlett', oasis: 'Oasis', kiosk: 'Kiosk',
}
export const stages = ['staged', 'downloading', 'verifying', 'merging', 'provisioning', 'activating'] as const
export type Stage = typeof stages[number]
export type Job = Readonly<{ target: ShellId; initial: 'unavailable' | 'staged'; stage: Stage; elapsed: number; express: boolean }>
export type Swap = Readonly<{ from: ShellId; target: ShellId; returnPhase: 'desktop' | 'lockscreen'; style: 'standard' | 'morph'; duration: number }>
export const durations: Record<Stage, number> = { staged: 800, downloading: 18000, verifying: 4000, merging: 5500, provisioning: 6500, activating: 3000 }
export const stageDuration = (job: Job) => durations[job.stage] * (job.express ? .35 : 1)
export function jobStatus(stage: Stage): ShellStatus {
  return stage === 'staged' ? 'staged' : stage === 'downloading' ? 'downloading' : 'provisioning'
}
export function advanceJob(job: Job, dt: number, online: boolean): Job | null {
  if (job.stage === 'downloading' && !online) return job
  const elapsed = job.elapsed + Math.max(0, dt)
  if (elapsed < stageDuration(job)) return { ...job, elapsed }
  const next = stages[stages.indexOf(job.stage) + 1]
  return next ? { ...job, stage: next, elapsed: 0 } : null
}
export function canManage(phase: SystemPhase) {
  return phase === 'desktop' || phase === 'lockscreen' || phase === 'signin'
}
export function returnPhase(phase: SystemPhase): Swap['returnPhase'] {
  return phase === 'desktop' ? 'desktop' : 'lockscreen'
}

/* Progress of the whole preparation, from 0 to 1. */
export function jobProgress(job: Job): number {
  const done = stages.slice(0, stages.indexOf(job.stage)).reduce((sum, stage) => sum + durations[stage], 0)
  const total = stages.reduce((sum, stage) => sum + durations[stage], 0)
  return (done + durations[job.stage] * Math.min(1, job.elapsed / stageDuration(job))) / total
}
