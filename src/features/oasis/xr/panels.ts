import type { ShownPanel } from '../world/renderer'
import { panelMatrix, stage } from '../world/stage'
import { snapshot } from './snapshot'

/* Pictures of the open windows, for a headset, a photo or a video. */
const pictures = new Map<string, { texture: WebGLTexture; element: HTMLElement; dirty: boolean }>()
let observer: MutationObserver | null = null
let working = false

const touch = (node: Node | null) => {
  for (const [id, anchor] of stage.anchors) if (node && anchor.element.contains(node)) { const known = pictures.get(id); if (known) known.dirty = true }
}
const touched = (event: Event) => touch(event.target instanceof Node ? event.target : null)

/* Keeps the pictures up to date while someone looks at them. */
export function followPanels(): () => void {
  const host = stage.camera
  if (!host) return () => undefined
  observer?.disconnect()
  observer = new MutationObserver(records => {
    // The world moves the windows through their style: that is not a change.
    for (const { target, type, attributeName } of records) {
      if (type === 'attributes' && attributeName === 'style' && [...stage.anchors.values()].some(item => item.element === target)) continue
      touch(target)
    }
  })
  observer.observe(host, { subtree: true, childList: true, characterData: true, attributes: true })
  for (const name of ['scroll', 'input', 'focusin', 'load']) host.addEventListener(name, touched, true)
  const timer = window.setInterval(() => { void refreshPanels(false) }, 70)
  return () => {
    window.clearInterval(timer)
    observer?.disconnect()
    for (const name of ['scroll', 'input', 'focusin', 'load']) host.removeEventListener(name, touched, true)
    pictures.forEach(item => stage.renderer?.gl.deleteTexture(item.texture))
    pictures.clear()
  }
}

/* One at a time, unless they are all needed now. */
export async function refreshPanels(all: boolean) {
  const { renderer } = stage
  if (!renderer || (working && !all)) return
  working = true
  try {
    for (const [id, { element }] of stage.anchors) {
      const known = pictures.get(id)
      if (known && known.element === element && !known.dirty && !all) continue
      if (known) known.dirty = false
      const image = await snapshot(element)
      if (image) pictures.set(id, { texture: renderer.panel(image, known?.texture), element, dirty: pictures.get(id)?.dirty ?? false })
      if (!all) break
    }
    for (const [id, { texture }] of pictures) if (!stage.anchors.has(id)) { renderer.gl.deleteTexture(texture); pictures.delete(id) }
  } finally { working = false }
}

export function shownPanels(): ShownPanel[] {
  const list: (ShownPanel & { readonly far: number })[] = []
  for (const [id, { texture }] of pictures) {
    const anchor = stage.anchors.get(id), matrix = anchor && panelMatrix(anchor)
    if (matrix) list.push({ texture, matrix, opacity: 1, far: Math.hypot(matrix[12], matrix[13], matrix[14]) })
  }
  return list.sort((a, b) => b.far - a.far)
}
export const forgetPanels = () => { pictures.forEach(item => stage.renderer?.gl.deleteTexture(item.texture)); pictures.clear() }
