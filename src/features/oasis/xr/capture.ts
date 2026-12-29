import { play } from '../core/sounds'
import { useOasisStore } from '../core/oasis.store'
import { viewOf } from '../world/math'
import { stage } from '../world/stage'
import { followPanels, forgetPanels, refreshPanels, shownPanels } from './panels'

function paint() {
  const { renderer } = stage
  if (!renderer) return
  renderer.begin(null, false)
  renderer.draw(stage.eyeOf(viewOf(stage.eye, stage.yaw, stage.pitch), stage.width * stage.density, stage.height * stage.density),
    { ...stage.scene(performance.now()), panels: shownPanels() })
}

/* Mixed reality photo: the place, the holograms and the windows. */
export async function takePhoto(): Promise<boolean> {
  const { renderer } = stage
  if (!renderer || stage.worn) return false
  await refreshPanels(true)
  paint()
  const blob = await new Promise<Blob | null>(resolve => { renderer.canvas.toBlob(resolve, 'image/jpeg', .9) })
  if (!recorder) forgetPanels()
  stage.redraw()
  if (!blob) return false
  play('shutter')
  useOasisStore.getState().keep('photo', URL.createObjectURL(blob))
  return true
}

let recorder: MediaRecorder | null = null
let stop: (() => void) | null = null
export const canRecord = () => typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype

export function toggleVideo() {
  if (recorder) { recorder.stop(); return }
  const { renderer } = stage
  if (!renderer || stage.worn || !canRecord()) return
  // VP9 loses most of the frames on a common computer.
  const type = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(item => MediaRecorder.isTypeSupported(item))
  const pieces: Blob[] = [], unfollow = followPanels(), { canvas } = renderer
  // The browser may take seconds to follow the canvas of the world: each picture
  // is copied, as soon as it is painted, to one that only exists for the video.
  const copy = document.createElement('canvas'), context = copy.getContext('2d', { alpha: false })
  copy.width = canvas.width & ~1
  copy.height = canvas.height & ~1
  let at = 0
  const unwatch = stage.watch(now => {
    stage.redraw()
    if (now - at < 30) return
    at = now
    requestAnimationFrame(() => { paint(); context?.drawImage(canvas, 0, 0, copy.width, copy.height) })
  })
  recorder = new MediaRecorder(copy.captureStream(30), { mimeType: type, videoBitsPerSecond: 8_000_000 })
  stop = () => { unwatch(); unfollow(); stage.redraw() }
  recorder.ondataavailable = event => { if (event.data.size) pieces.push(event.data) }
  recorder.onstop = () => {
    stop?.()
    recorder = null
    useOasisStore.getState().set({ recording: false })
    if (pieces.length) useOasisStore.getState().keep('video', URL.createObjectURL(new Blob(pieces, { type: pieces[0].type })))
  }
  recorder.start(500)
  play('shutter')
  useOasisStore.getState().set({ recording: true })
}
/* Leaving the world ends the video that was being recorded. */
export const endVideo = () => { recorder?.stop() }
