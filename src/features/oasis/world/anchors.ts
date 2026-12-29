import { useLayoutEffect, useRef, useState } from 'react'

import { leash, stage, towards, type Anchor } from './stage'

/* Hangs an element in the world. Its pose is asked on every frame. */
export function useAnchor<T extends HTMLElement>(id: string, pose: Anchor['pose']) {
  const element = useRef<T>(null)
  const latest = useRef(pose)
  useLayoutEffect(() => { latest.current = pose })
  useLayoutEffect(() => {
    if (!element.current) return
    stage.anchors.set(id, { element: element.current, pose: delta => latest.current(delta) })
    return () => { stage.anchors.delete(id) }
  }, [id])
  return element
}

export interface Follow { readonly distance?: number; readonly lower?: number; readonly slack?: number; readonly size?: number; readonly tight?: boolean }

/* A surface that stays in front of the visitor without being stuck to them. */
export function useFollow<T extends HTMLElement>(id: string, { distance = 1.6, lower = 0, slack = .42, size = 1, tight = false }: Follow = {}) {
  const [pose] = useState(() => {
    const at = { yaw: stage.toYaw, pitch: stage.toPitch + lower }
    return (delta: number) => {
      leash(at, slack, lower, delta, tight)
      return towards(at.yaw, at.pitch, distance, size)
    }
  })
  return useAnchor<T>(id, pose)
}
