import type { PadButton } from '../../core/gamepad/gamepad'

export type Direction = Extract<PadButton, 'up' | 'down' | 'left' | 'right'>

const focusable = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
const scopes = 'dialog[open], [aria-modal="true"], .mshell-switch, .mshell-store, [data-pad-scope]'
const typed = new Set(['text', 'password', 'email', 'search', 'number', 'tel', 'url', ''])

export const isTextField = (element: Element | null): element is HTMLInputElement =>
  element instanceof HTMLInputElement && typed.has(element.type) && !element.readOnly

/* Hidden radio buttons are found through the row that represents them. */
const shape = (element: HTMLElement) =>
  element instanceof HTMLInputElement && !typed.has(element.type) ? element.closest('label') ?? element : element

function isReachable(element: HTMLElement): boolean {
  if (element.closest('[inert]')) return false
  const box = shape(element)
  if (!box.checkVisibility({ visibilityProperty: true })) return false
  const { width, height } = box.getBoundingClientRect()
  return width > 1 && height > 1
}

/* The surface on top is the only one that receives the focus. */
export function focusScope(): ParentNode {
  const found = [...document.querySelectorAll<HTMLElement>(scopes)].filter(item => item.checkVisibility() && !item.closest('[inert]'))
  return found.at(-1) ?? document
}

const reachable = (scope: ParentNode) =>
  [...scope.querySelectorAll<HTMLElement>(focusable)].filter(isReachable)

export function focusElement(element: HTMLElement) {
  element.focus({ preventScroll: true })
  shape(element).scrollIntoView({
    block: 'nearest', inline: 'nearest',
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
}

export function focusFirst(scope = focusScope()): boolean {
  const list = reachable(scope)
  const first = list.find(item => item.hasAttribute('data-autofocus'))
    ?? list.find(item => item instanceof HTMLInputElement && item.type === 'radio' && item.checked)
    ?? list.find(item => isTextField(item) && !item.value)
    ?? list.find(item => item.dataset.appearance === 'primary' || item.hasAttribute('data-primary'))
    ?? list[0]
  if (!first) return false
  focusElement(first)
  return true
}

export function currentFocus(): HTMLElement | null {
  const element = document.activeElement
  return element instanceof HTMLElement && element !== document.body && isReachable(element) && focusScope().contains(element)
    ? element : null
}

/* The nearest one in that direction; those in the same row or column win. */
export function moveFocus(direction: Direction): boolean {
  const scope = focusScope()
  const current = currentFocus()
  if (!current) return focusFirst(scope)

  const from = shape(current).getBoundingClientRect()
  const horizontal = direction === 'left' || direction === 'right'
  const forward = direction === 'right' || direction === 'down'
  const span = (rect: DOMRect, main: boolean) => horizontal === main ? [rect.left, rect.right] as const : [rect.top, rect.bottom] as const
  const [start, end] = span(from, true)
  const [low, high] = span(from, false)

  let best: HTMLElement | null = null
  let score = Infinity
  for (const element of reachable(scope)) {
    if (element === current) continue
    const rect = shape(element).getBoundingClientRect()
    const [near, far] = span(rect, true)
    const [first, last] = span(rect, false)
    const gap = forward ? near - end : start - far
    if (gap < -Math.min(12, (end - start) / 2) || (forward ? near <= start : far >= end)) continue
    const apart = Math.max(0, first - high, low - last)
    // Sideways never jumps to another row.
    if (horizontal && apart > (high - low) * .75) continue
    const value = Math.max(0, gap) + apart * 3 + Math.abs(first + last - low - high) * .12
    if (value < score) { score = value; best = element }
  }
  if (!best) return false
  focusElement(best)
  return true
}

/* React listens to the setter of the browser, not to the one of the element. */
export function setFieldValue(field: HTMLInputElement | HTMLSelectElement, value: string) {
  const owner = field instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(owner.prototype, 'value')?.set?.call(field, value)
  field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
}

export function scrollFocus(amount: number) {
  let element: HTMLElement | null = currentFocus() ?? document.querySelector<HTMLElement>('[data-pad-scroll]')
  while (element && element.scrollHeight <= element.clientHeight + 2) element = element.parentElement
  element?.scrollBy({ top: amount })
}
