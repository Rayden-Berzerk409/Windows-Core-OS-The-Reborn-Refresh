import { RAD, turn } from '../world/math'
import { stage } from '../world/stage'
import { useOasisStore, type OasisAppId, type SettingsPage } from './oasis.store'

const WIDE = 44 * RAD

/* Opens an app where there is room for it and looks there. */
export function openApp(app: OasisAppId, detail?: { page?: SettingsPage; address?: string }) {
  const { slates, open } = useOasisStore.getState(), known = slates.find(item => item.app === app)
  if (known) {
    open(app, known.yaw, known.pitch, detail)
    if (!known.follow) stage.look(known.yaw, known.pitch)
    return
  }
  const taken = (yaw: number) => slates.some(item => !item.follow && Math.abs(turn(item.yaw, yaw)) < WIDE * .9)
  const side = [0, 1, -1, 2, -2, 3, -3, 4].find(k => !taken(stage.toYaw + k * WIDE)) ?? 0
  const yaw = stage.toYaw + side * WIDE, pitch = Math.max(-.12, Math.min(.12, stage.toPitch))
  open(app, yaw, pitch, detail)
  stage.look(yaw, pitch)
}
