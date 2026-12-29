import { create } from 'zustand'

import { useOasisStore } from '../core/oasis.store'
import { pressWorld } from '../world/holograms'
import { add, clamp, hitPlane, length, scale, type Ray, type Vec3 } from '../world/math'
import { boundsOf, panelMatrix, stage, type Anchor } from '../world/stage'

type Field = HTMLInputElement | HTMLTextAreaElement
/* What the page has to show while a headset is worn. */
export const useHeadset = create<{ practice: boolean; typing: Field | null }>()(() => ({ practice: false, typing: null }))

export function writeField(field: Field, value: string) {
  const owner = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(owner.prototype, 'value')?.set?.call(field, value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

interface Found { readonly anchor: Anchor; readonly element: Element; readonly point: Vec3; readonly normal: Vec3; readonly u: number }

/* The windows are flat on the page while they float in the headset: the one
   under the ray is moved until that point is in the middle of the page, and
   the browser says what is there. */
function under(ray: Ray): Found | null {
  let best: { anchor: Anchor; distance: number; u: number; v: number } | null = null
  for (const anchor of stage.anchors.values()) {
    const m = panelMatrix(anchor)
    if (!m) continue
    const hit = hitPlane(ray, m, length([m[0], m[1], m[2]]), length([m[4], m[5], m[6]]))
    if (hit && (!best || hit.distance < best.distance)) best = { anchor, ...hit }
  }
  if (!best) return null
  const { anchor, distance, u, v } = best, { element, matrix: m } = anchor
  const x = window.innerWidth / 2, y = window.innerHeight / 2
  const { left, top, width, height } = boundsOf(element), px = left + u * width, py = top + v * height
  element.style.translate = `${x - px}px ${y - py}px`
  const inside = document.elementsFromPoint(x, y).find(item => element.contains(item))
  // Between a window and what stands out of it there is nothing.
  if (!inside || (inside === element && (px < 0 || py < 0 || px > element.offsetWidth || py > element.offsetHeight))) return null
  return { anchor, element: inside, point: add(ray.origin, scale(ray.direction, distance)), normal: m ? [m[8], m[9], m[10]] : [0, 0, 1], u }
}

const send = (target: EventTarget, type: string, pressed = false) => {
  const about = { bubbles: true, cancelable: true, composed: true, clientX: window.innerWidth / 2, clientY: window.innerHeight / 2, button: 0, buttons: pressed ? 1 : 0, view: window }
  target.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, { ...about, pointerId: 77, pointerType: 'mouse', isPrimary: true }) : new MouseEvent(type, about))
}
const touchable = 'button, a, input, select, textarea, label, summary, [role="tab"], [role="button"]'

/* A hand, a controller or a gaze that points. */
export class Hand {
  ray: Ray = { origin: [0, 0, 0], direction: [0, 0, -1] }
  pressed = false
  point: Vec3 = [0, 0, -2]
  normal: Vec3 = [0, 0, 1]
  private over: Element | null = null
  private lit: Element | null = null
  private down: { readonly element: Element | null; readonly at: number; readonly slider: HTMLInputElement | null } | null = null
  private turned = false

  /* Finds what the ray touches, once a frame. */
  aim(ray: Ray) {
    this.ray = ray
    const found = under(ray)
    if (found) { this.point = found.point; this.normal = found.normal }
    else {
      const hit = stage.shape.hit(ray)
      this.point = hit?.position ?? add(ray.origin, scale(ray.direction, 5))
      this.normal = hit?.normal ?? scale(ray.direction, -1)
    }
    const element = found?.element ?? null
    if (element !== this.over) {
      if (this.over) send(this.over, 'pointerout')
      this.over = element
      if (element) send(element, 'pointerover')
      const lit = element?.closest(touchable) ?? null
      if (lit !== this.lit) { this.lit?.removeAttribute('data-ray'); lit?.setAttribute('data-ray', ''); this.lit = lit }
    }
    const slider = this.down?.slider
    if (slider && found) this.slide(slider)
    else if (element && !stage.dragging) send(element, 'pointermove', this.pressed)
  }

  private slide(slider: HTMLInputElement) {
    const box = slider.getBoundingClientRect(), k = clamp((window.innerWidth / 2 - box.left) / box.width, 0, 1)
    const low = Number(slider.min || 0), high = Number(slider.max || 100), next = String(Math.round(low + k * (high - low)))
    if (next !== slider.value) writeField(slider, next)
  }

  press() {
    this.pressed = true
    stage.ray = this.ray
    const element = this.over, slider = element instanceof HTMLInputElement && element.type === 'range' ? element : null
    this.down = { element, at: performance.now(), slider }
    if (slider) this.slide(slider)
    else if (element) { send(element, 'pointerdown', true); send(element, 'mousedown', true) }
    else if (stage.free && !useHeadset.getState().typing) {
      if (pressWorld()) this.down = null
    }
  }

  release() {
    const { down } = this
    this.pressed = false
    this.down = null
    const carried = stage.dragging
    send(this.over ?? window, 'pointerup')
    if (!this.over || carried) { if (carried) window.dispatchEvent(new Event('pointerup')) }
    if (!down || down.slider || carried) return
    if (!down.element) {
      const { selected, start, set } = useOasisStore.getState()
      if (this.over || performance.now() - down.at > 450) return
      if (useHeadset.getState().typing) useHeadset.setState({ typing: null })
      else if (stage.free && (selected !== null || start !== 'closed')) set({ selected: null, start: 'closed' })
      else if (stage.free) stage.scan(this.point)
      return
    }
    const same = down.element === this.over || (!!this.lit && this.lit.contains(down.element))
    if (!same || !this.over) return
    send(this.over, 'mouseup')
    const field = this.over.closest('input, textarea, select')
    if (field instanceof HTMLSelectElement) {
      field.selectedIndex = (field.selectedIndex + 1) % field.options.length
      field.dispatchEvent(new Event('change', { bubbles: true }))
      return
    }
    send(this.over, 'click')
    const typed = field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'file'].includes(field.type))
    if (typed) { field.focus(); useHeadset.setState({ typing: field }) }
  }

  /* The stick scrolls what is pointed at; to the sides, the visitor turns. */
  stick(x: number, y: number, delta: number, turn: (side: number) => void) {
    if (Math.abs(y) > .2) {
      let element = this.over
      while (element && !(element.scrollHeight > element.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(element).overflowY))) element = element.parentElement
      element?.scrollBy({ top: y * 900 * delta })
    }
    if (Math.abs(x) < .4) this.turned = false
    else if (Math.abs(x) > .7 && !this.turned) { this.turned = true; turn(Math.sign(x)) }
  }

  drop() {
    if (this.pressed) window.dispatchEvent(new Event('pointerup'))
    this.lit?.removeAttribute('data-ray')
    this.over = this.lit = this.down = null
    this.pressed = false
  }
}

export function toggleStart() {
  const { start, set } = useOasisStore.getState()
  if (stage.free) set({ start: start === 'closed' ? 'pinned' : 'closed' })
}
