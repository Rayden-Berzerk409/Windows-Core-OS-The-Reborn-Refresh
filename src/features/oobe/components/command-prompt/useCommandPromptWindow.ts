
import {
  useEffect,
  useRef,
  useState,
} from 'react'

import type {
  PointerEvent as ReactPointerEvent,
} from 'react'

/* ========================================
   WCOS Command Prompt
   Window Interaction Engine V1.0
   ======================================== */

export type CommandPromptWindowMode =
  | 'normal'
  | 'minimized'
  | 'maximized'

interface WindowPosition {
  x: number
  y: number
}

interface DragSession {
  pointerId: number
  offsetX: number
  offsetY: number
}

const WINDOW_WIDTH = 720
const WINDOW_HEIGHT = 400
const WINDOW_MARGIN = 12

function clamp(
  value: number,
  minimum: number,
  maximum: number,
) {
  return Math.min(
    Math.max(value, minimum),
    maximum,
  )
}

function constrainPosition(
  position: WindowPosition,
): WindowPosition {
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  const width = Math.min(
    WINDOW_WIDTH,
    Math.max(0, viewportWidth - 24),
  )

  const height = Math.min(
    WINDOW_HEIGHT,
    Math.max(0, viewportHeight - 24),
  )

  return {
    x: clamp(
      position.x,
      0,
      Math.max(0, viewportWidth - width),
    ),

    y: clamp(
      position.y,
      0,
      Math.max(0, viewportHeight - height),
    ),
  }
}

export function useCommandPromptWindow() {
  const hostRef = useRef<HTMLElement>(null)

  const dragRef =
    useRef<DragSession | null>(null)

  const previousModeRef =
    useRef<'normal' | 'maximized'>('normal')

  const [mode, setMode] =
    useState<CommandPromptWindowMode>(
      'normal',
    )

  const [position, setPosition] =
    useState<WindowPosition | null>(null)

  const [dragging, setDragging] =
    useState(false)

  useEffect(() => {
    function handleResize() {
      dragRef.current = null

      setDragging(false)

      setPosition((current) =>
        current
          ? constrainPosition(current)
          : null,
      )
    }

    window.addEventListener(
      'resize',
      handleResize,
    )

    return () => {
      window.removeEventListener(
        'resize',
        handleResize,
      )
    }
  }, [])

  function stopDragging() {
    dragRef.current = null
    setDragging(false)
  }


function restoreWindow() {
  stopDragging()

  if (mode === 'minimized') {
    setMode(previousModeRef.current)
  }
}


  function toggleMinimize() {
    stopDragging()

    if (mode === 'minimized') {
      setMode(previousModeRef.current)
      return
    }

    previousModeRef.current = mode

    setMode('minimized')
  }

  function toggleMaximize() {
    stopDragging()

    if (mode === 'maximized') {
      setMode('normal')
      return
    }

    if (mode === 'minimized') {
      setMode(previousModeRef.current)
      return
    }

    setMode('maximized')
  }

  function handlePointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
  ) {
    if (
      mode !== 'normal' ||
      event.button !== 0 ||
      !event.isPrimary ||
      dragRef.current
    ) {
      return
    }

    const host = hostRef.current

    if (!host) {
      return
    }

    const bounds =
      host.getBoundingClientRect()

    event.currentTarget.setPointerCapture(
      event.pointerId,
    )

    dragRef.current = {
      pointerId: event.pointerId,

      offsetX:
        event.clientX - bounds.left,

      offsetY:
        event.clientY - bounds.top,
    }

    setPosition({
      x: bounds.left,
      y: bounds.top,
    })

    setDragging(true)
  }

  function handlePointerMove(
    event: ReactPointerEvent<HTMLDivElement>,
  ) {
    const drag = dragRef.current

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return
    }

    setPosition(
      constrainPosition({
        x: event.clientX - drag.offsetX,
        y: event.clientY - drag.offsetY,
      }),
    )
  }

  function handlePointerEnd(
    event: ReactPointerEvent<HTMLDivElement>,
  ) {
    if (
      dragRef.current?.pointerId !==
      event.pointerId
    ) {
      return
    }

    stopDragging()

    if (
      event.currentTarget.hasPointerCapture(
        event.pointerId,
      )
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId,
      )
    }
  }

  function handleLostPointerCapture() {
    stopDragging()
  }

  return {
    hostRef,
    mode,
    position,
    dragging,
    minimizedMargin: WINDOW_MARGIN,

    restoreWindow,

    toggleMinimize,
    toggleMaximize,

    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleLostPointerCapture,
  }
}
