import type { BootSession } from './boot.types'
export const installationBootStages = [
  'oem-power-on', 'boot-manager-loading', 'winpe-initialization',
  'pre-command-blackout', 'setup-command-flash', 'setup-initialization', 'setup-transition',
] as const
export type InstallationBootStage = typeof installationBootStages[number]
const durations = {
  authentic: [2000, 5000, 4000, 200, 150, 650, 1819],
  express: [1500, 1500, 1000, 200, 150, 150, 1819],
} as const
export function getInstallationBootProgress(mode: BootSession['mode'], elapsedMs: number) {
  const times = durations[mode]
  const totalMs = times.reduce<number>((sum, time) => sum + time, 0)
  const elapsed = Math.min(totalMs, Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0))
  let end = 0
  for (const [index, duration] of times.entries()) {
    end += duration
    if (elapsed < end) return { stage: installationBootStages[index], totalMs,
      completed: false, nextBoundaryMs: end, stageElapsedMs: elapsed - (end - duration) }
  }
  return { stage: 'setup-transition' as const, totalMs, completed: true,
    nextBoundaryMs: null, stageElapsedMs: times[6] }
}
