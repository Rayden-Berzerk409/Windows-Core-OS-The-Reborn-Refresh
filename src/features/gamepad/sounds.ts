import { useDesktopStore } from '../shell/core/desktop.store'

export type PadSound = 'move' | 'select' | 'back' | 'open' | 'achievement'

/* Own, synthesized tones: [frequency, start, length] */
const tones: Record<PadSound, readonly (readonly [number, number, number])[]> = {
  move: [[620, 0, .035]],
  select: [[520, 0, .05], [780, .035, .07]],
  back: [[560, 0, .05], [400, .035, .07]],
  open: [[330, 0, .08], [495, .05, .1], [660, .1, .14]],
  achievement: [[523, 0, .14], [659, .1, .14], [784, .2, .16], [1047, .32, .42]],
}

let context: AudioContext | null = null
let enabled = true
export const setPadSounds = (on: boolean) => { enabled = on }

export function playSound(sound: PadSound) {
  const { volume } = useDesktopStore.getState()
  if (!enabled || !volume || typeof AudioContext === 'undefined') return
  try {
    context ??= new AudioContext()
    // Browsers keep it silent until the first click or key.
    if (context.state === 'suspended') { void context.resume(); return }
    for (const [frequency, start, length] of tones[sound]) {
      const from = context.currentTime + start
      const tone = context.createOscillator()
      const gain = context.createGain()
      tone.type = 'sine'
      tone.frequency.value = frequency
      gain.gain.setValueAtTime(0, from)
      gain.gain.linearRampToValueAtTime(volume / 100 * (sound === 'move' ? .035 : .07), from + .008)
      gain.gain.exponentialRampToValueAtTime(.0001, from + length)
      tone.connect(gain).connect(context.destination)
      tone.start(from)
      tone.stop(from + length + .02)
    }
  } catch { /* Without audio everything else goes on. */ }
}
