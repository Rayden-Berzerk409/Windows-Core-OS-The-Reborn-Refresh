import { useLayoutEffect, useRef, type RefObject } from 'react'

import type { ShellWindow } from '../core/desktop.types'
import { getViewport, windowBox } from '../core/viewport'
import { appIcon } from './shell-apps'

const ENTER = 'cubic-bezier(.1, .9, .2, 1)'
const EXIT = 'cubic-bezier(.35, .1, .7, .7)'
const RESIZE = 'cubic-bezier(.2, .8, .2, 1)'

/* Where a minimised window ends: its own button in the taskbar. */
function towardsTaskbar(win: ShellWindow): Keyframe {
  const view = getViewport()
  const box = windowBox(win, view)
  const button = document.querySelector(`.x10-taskbar [data-app="${appIcon(win.app)}"]`)?.getBoundingClientRect()
  const x = button ? button.left + button.width / 2 : view.width / 2
  const y = view.height - view.bar / 2
  return {
    translate: `${x - box.x - box.width / 2}px ${y - box.y - box.height / 2}px`,
    scale: '.14',
  }
}

const bounds = (win: ShellWindow): Keyframe => {
  const { x, y, width, height } = windowBox(win, getViewport())
  return { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` }
}

/* Movements of a Windows 11 window: it opens and closes around its centre,
   minimises to its taskbar button and grows from its previous bounds. */
export function useWindowMotion(ref: RefObject<HTMLElement | null>, win: ShellWindow, {
  overview, closing, reduced, onClosed,
}: {
  overview: boolean
  closing: boolean
  reduced: boolean
  onClosed: () => void
}) {
  const previous = useRef<{ win: ShellWindow; overview: boolean; closing: boolean } | null>(null)
  const running = useRef<Animation | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const before = previous.current
    previous.current = { win, overview, closing }
    if (!element) return

    function play(frames: Keyframe[], duration: number, easing: string) {
      running.current?.cancel()
      const animation = element!.animate(frames, { duration: reduced ? 1 : duration, easing })
      running.current = animation
      return animation
    }

    // A movement that interrupts another continues from where it was.
    function current(): Keyframe {
      if (running.current?.playState !== 'running') return { translate: '0px 0px', scale: '1', opacity: 1 }
      const { translate, scale, opacity } = getComputedStyle(element!)
      return { translate: translate === 'none' ? '0px 0px' : translate, scale: scale === 'none' ? '1' : scale, opacity }
    }

    if (closing) {
      if (before?.closing) return
      const from = current()
      play([from, { ...from, scale: '.9', opacity: 0 }], win.minimized ? 1 : 170, EXIT).onfinish = onClosed
    } else if (!before) {
      if (!win.minimized) play([{ scale: '.88', opacity: 0 }, { opacity: 1, offset: .5 }, { scale: '1', opacity: 1 }], 260, ENTER)
    } else if (before.win.minimized !== win.minimized) {
      // The task view already moves its own thumbnails.
      if (overview || before.overview) return
      const away = towardsTaskbar(win)
      const from = current()
      const visibility = 'visible'
      if (win.minimized) {
        play([{ ...from, visibility }, { opacity: 1, visibility, offset: .4 }, { ...away, opacity: 0, visibility }], 250, EXIT)
      } else {
        const start = running.current?.playState === 'running' ? from : { ...away, opacity: 0 }
        play([{ ...start, visibility }, { opacity: 1, visibility, offset: .4 },
          { translate: '0px 0px', scale: '1', opacity: 1, visibility }], 320, ENTER)
      }
    } else if (win.minimized && before.overview && !overview) {
      play([{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], 160, EXIT)
    } else if (before.win.snap !== win.snap && !win.minimized) {
      // Dragging a snapped window away must follow the pointer at once.
      if (!win.snap && element.querySelector('.x10-titlebar:active')) return
      play([bounds(before.win), bounds(win)], 280, RESIZE)
    }
  }, [closing, onClosed, overview, reduced, ref, win])
}
