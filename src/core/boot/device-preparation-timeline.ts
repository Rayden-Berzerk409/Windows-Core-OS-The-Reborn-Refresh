import type { BootSession } from './boot.types'

export const preparationPercentages = [22, 31, 38, 43, 47, 52, 60, 66, 73, 78, 84, 89, 92, 97, 100] as const
const authentic = [1005, 20046, 2007, 1079, 1092, 2002, 1097, 1035, 1013, 1055, 2005, 1093, 2008, 1097, 2000, 1095, 2000, 2000, 63007, 2080]
const express = [500, 2000, 500, ...preparationPercentages.map(() => 500), 5000, 1000]
export const firstLogoDurationMs = 4000
export function getPreparationProgress(mode: BootSession['mode'], elapsedMs: number) {
  const times = mode === 'authentic' ? authentic : express
  const totalMs = times.reduce((a, b) => a + b, 0)
  const elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0)
  let end = 0
  for (let index = 0; index < times.length; index++) {
    end += times[index]
    if (elapsed < end) return { index, totalMs, nextBoundaryMs: end, completed: false,
      message: index === 1 ? 'services' : index === 18 ? 'preparing' : index === 19 ? 'restarting' : 'devices',
      percent: index >= 3 && index < 18 ? preparationPercentages[index - 3] : null }
  }
  return { index: 19, totalMs, nextBoundaryMs: null, completed: true, message: 'restarting', percent: null }
}
export const postBootStages = ['oem-power-on', 'boot-manager-loading', 'ring-only', 'blackout', 'oem-reveal', 'initial-wait'] as const
export function getPostBootProgress(mode: BootSession['mode'], first: boolean, elapsedMs: number) {
  const times = mode === 'authentic'
    ? [2000, 5000, 4000, 200, firstLogoDurationMs, first ? 21360 : 15400]
    : [500, 1500, 1000, 200, firstLogoDurationMs, 2000]
  let end = 0
  for (const [index, duration] of times.entries()) {
    end += duration
    if (elapsedMs < end) return { stage: postBootStages[index], nextBoundaryMs: end, completed: false, totalMs: times.reduce((a,b) => a+b, 0) }
  }
  return { stage: 'initial-wait' as const, nextBoundaryMs: null, completed: true, totalMs: end }
}
export function getFirstExperienceProgress(mode: BootSession['mode'], elapsedMs: number) {
  const duration = mode === 'authentic' ? 5000 : 1500
  return { completed: elapsedMs >= duration, nextBoundaryMs: duration }
}
