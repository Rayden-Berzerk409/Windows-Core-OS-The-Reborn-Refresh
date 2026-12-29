import type { ShellId } from '../../core/types/system.types'

import firstExperience from './cinematics/WCOS_First_Experience_Cinematic_V1.mp4'
import focus from './post-oobe/WCOS_Morphogenesis_Focus_Loop_1080p30.mp4'
import reveal from './post-oobe/WCOS_Morphogenesis_Reveal_Handover_1080p30.mp4'

export interface OOBECinematics {
  readonly firstExperience: string
  /* The first film of Windows 10X was framed to be enlarged. */
  readonly enlarged: boolean
  readonly focus: string
  readonly reveal: string
}

const shared: OOBECinematics = { firstExperience, enlarged: true, focus, reveal }

/* Films of each shell. Placing the files in its folder is enough: until they
   exist, the shared ones are shown. */
const own = import.meta.glob<string>(
  ['./aruba/*.mp4', './scarlett/*.mp4', './kiosk/*.mp4', './oasis/*.mp4'],
  { eager: true, query: '?url', import: 'default' },
)

export function getOOBECinematics(shell: ShellId | null): OOBECinematics {
  const first = own[`./${shell}/First_Experience.mp4`]
  const ownFocus = own[`./${shell}/PostOOBE_Focus.mp4`]
  const ownReveal = own[`./${shell}/PostOOBE_Reveal.mp4`]
  // The reveal continues the last frame of the focus loop: both or none.
  const pair = ownFocus && ownReveal

  return {
    firstExperience: first ?? shared.firstExperience,
    enlarged: !first,
    focus: pair ? ownFocus : shared.focus,
    reveal: pair ? ownReveal : shared.reveal,
  }
}
