import { create } from 'zustand'

import { keep } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import type { PlaceId } from './oasis.assets'

interface OasisSetup {
  /* How the visor was adjusted, from 0 to 100, and whether the eyes were calibrated. */
  readonly fit: number
  readonly calibrated: boolean
  readonly place: PlaceId
}
const initial: OasisSetup = { fit: 18, calibrated: false, place: 'loft' }

/* Answers of the OOBE that only a headset asks for. */
export const useOasisSetup = create<OasisSetup & { choose: (patch: Partial<OasisSetup>) => void }>()(set => ({
  ...initial,
  choose: patch => set(patch),
}))

/* A new installation forgets them. */
useSystemStore.subscribe((state, previous) => {
  if (state.phase !== previous.phase && state.phase === 'setup') useOasisSetup.setState(initial)
})

keep('oasis-setup', useOasisSetup, ({ fit, calibrated, place }) => ({ fit, calibrated, place }))
