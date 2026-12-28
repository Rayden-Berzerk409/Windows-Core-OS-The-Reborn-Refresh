import { useState, type ReactNode } from 'react'

/* Keeps a panel mounted until its closing movement ends. */
export function Presence({ show, children }: { show: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(show)
  if (show && !mounted) setMounted(true)
  if (!show && !mounted) return null

  return (
    <div className="x10-presence" data-closing={!show} inert={!show} onTransitionEnd={event => {
      const panel = event.target instanceof Element ? event.target.parentElement : null
      if (!show && panel === event.currentTarget && event.propertyName === 'translate') setMounted(false)
    }}>{children}</div>
  )
}
