import { useEffect, useRef } from 'react'
import type { SetupErrorId } from '../../../../core/setup-errors'

export interface SetupErrorScreenProps {
  errorId: SetupErrorId
}

// Visible copy belongs to SetupContentPanel; this component manages entry focus.
export default function SetupErrorScreen({ errorId }: SetupErrorScreenProps) {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const panel = marker.current?.closest<HTMLElement>('.wcos-setup-content-panel')
    if (!panel) return

    const previousTabIndex = panel.getAttribute('tabindex')
    panel.setAttribute('tabindex', '-1')
    panel.focus()

    return () => {
      if (previousTabIndex === null) panel.removeAttribute('tabindex')
      else panel.setAttribute('tabindex', previousTabIndex)
    }
  }, [errorId])

  return <span ref={marker} hidden aria-hidden="true" data-setup-error={errorId} />
}
