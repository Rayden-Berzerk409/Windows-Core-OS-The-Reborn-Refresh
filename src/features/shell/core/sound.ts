import { useDesktopStore } from './desktop.store'
import { shellAssets } from './shell.assets'

let player: HTMLAudioElement | null = null
let playing = ''

/* Startup sound of the concept or of a shell, at the volume of the virtual
   computer. */
export function playStartupSound(source: string = shellAssets.startupSound): void {
  if (!player || playing !== source) {
    player?.pause()
    player = new Audio(source)
    playing = source
  }
  player.volume = useDesktopStore.getState().volume / 100
  player.currentTime = 0
  // Browsers may refuse sound before the first click on the page.
  player.play().catch(() => undefined)
}

export function stopStartupSound(): void {
  player?.pause()
}

/* Short tone that Windows plays when the volume slider is released. */
export function playVolumeSample(): void {
  const { volume } = useDesktopStore.getState()
  if (!volume) return
  const context = new AudioContext()
  const tone = context.createOscillator()
  const gain = context.createGain()
  tone.frequency.value = 660
  gain.gain.setValueAtTime(volume / 100 * .25, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .35)
  tone.connect(gain).connect(context.destination)
  tone.onended = () => { void context.close() }
  tone.start()
  tone.stop(context.currentTime + .35)
}
