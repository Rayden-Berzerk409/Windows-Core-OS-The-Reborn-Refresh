import { useDesktopStore } from '../../shell/core/desktop.store'
import { stage } from '../world/stage'
import { anglesOf, turn, type Vec3 } from '../world/math'
import { useOasisStore } from './oasis.store'

type Note = readonly [frequency: number, delay: number, length: number, level: number]
const voices = {
  tap: [[920, 0, .07, .5], [1380, .012, .05, .25]],
  open: [[392, 0, .22, .35], [587, .05, .26, .35], [784, .1, .34, .3]],
  close: [[587, 0, .16, .3], [392, .05, .22, .3]],
  place: [[262, 0, .3, .5], [523, .02, .24, .3], [1046, .05, .3, .12]],
  shutter: [[1800, 0, .03, .5], [1200, .07, .05, .5]],
  done: [[523, 0, .3, .3], [659, .1, .3, .3], [784, .2, .3, .3], [1046, .3, .6, .3]],
  wrong: [[220, 0, .16, .5], [196, .1, .2, .5]],
  world: [[131, 0, 3.4, 1], [196, .3, 3.2, .84], [294, .7, 3, .68], [392, 1.2, 3, .56], [588, 1.9, 3.2, .4], [784, 2.5, 3.4, .26]],
} satisfies Record<string, readonly Note[]>
export type SoundId = keyof typeof voices

let context: AudioContext | null = null

/* Every sound comes from its place in the world. */
export function play(id: SoundId, from?: Vec3) {
  const volume = useDesktopStore.getState().volume / 100
  if (!volume || !useOasisStore.getState().sounds) return
  try {
    context ??= new AudioContext()
    void context.resume()
    const now = context.currentTime + .01, out = context.createStereoPanner(), side = from ? Math.sin(turn(stage.yaw, anglesOf(from).yaw)) : 0
    out.pan.value = side * .85
    out.connect(context.destination)
    for (const [frequency, delay, length, level] of voices[id]) {
      const tone = context.createOscillator(), gain = context.createGain(), at = now + delay, slow = id === 'world'
      tone.type = slow ? 'triangle' : 'sine'
      tone.frequency.value = frequency
      gain.gain.setValueAtTime(.0001, at)
      gain.gain.exponentialRampToValueAtTime(level * volume * .22, at + (slow ? length * .35 : .008))
      gain.gain.exponentialRampToValueAtTime(.0001, at + length)
      tone.connect(gain).connect(out)
      tone.start(at)
      tone.stop(at + length + .05)
    }
  } catch { /* The browser may refuse sound before the first click. */ }
}
export function hush() { void context?.suspend() }
