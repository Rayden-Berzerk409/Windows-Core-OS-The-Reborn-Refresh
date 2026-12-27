
import {
  useEffect,
  useRef,
} from 'react'

import type {
  CSSProperties,
} from 'react'

import { useTranslation } from 'react-i18next'

import {
  OOBECommandPromptTitleBar,
} from './OOBECommandPromptTitleBar'

import {
  OOBECommandPromptConsole,
} from './OOBECommandPromptConsole'

import {
  useCommandPromptWindow,
} from './useCommandPromptWindow'

import type {
  VirtualCommandExecutor,
} from '../../../../core/commands'

import '../../styles/oobe.command-prompt.css'

/* ========================================
   WCOS OOBE Command Prompt Host V1.2
   Window Activation Integration
   ======================================== */

interface OOBECommandPromptHostProps {
  onClose: () => void
  activationRequest?: number

  onExecuteCommand?: VirtualCommandExecutor
}

export function OOBECommandPromptHost({
  onClose,
  activationRequest = 0,
  onExecuteCommand,
}: OOBECommandPromptHostProps) {
  const { t } = useTranslation('oobe')

  const {
    hostRef,
    mode,
    position,
    dragging,

    restoreWindow,

    toggleMinimize,
    toggleMaximize,

    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleLostPointerCapture,
  } = useCommandPromptWindow()

  const lastActivationRef =
    useRef(activationRequest)

  useEffect(() => {
    if (
      lastActivationRef.current ===
      activationRequest
    ) {
      return
    }

    lastActivationRef.current =
      activationRequest

    if (mode === 'minimized') {
      restoreWindow()
    }
  }, [
    activationRequest,
    mode,
    restoreWindow,
  ])

  const title = t('commandPrompt.title')

  const style: CSSProperties | undefined =
    mode === 'normal' && position !== null
      ? {
          left: position.x,
          top: position.y,
          transform: 'none',
        }
      : undefined

  return (
    <section
      ref={hostRef}
      className="wcos-oobe-cmd-host"

      data-window-mode={mode}
      data-dragging={dragging}

      style={style}

      role="dialog"
      aria-modal={false}
      aria-label={title}
    >
      <OOBECommandPromptTitleBar
        title={title}
        mode={mode}

        minimizeLabel={t(
          'commandPrompt.minimize',
        )}

        maximizeLabel={t(
          'commandPrompt.maximize',
        )}

        restoreLabel={t(
          'commandPrompt.restore',
        )}

        closeLabel={t(
          'commandPrompt.close',
        )}

        onMinimize={toggleMinimize}
        onMaximize={toggleMaximize}
        onClose={onClose}

        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerEnd={handlePointerEnd}

        onLostPointerCapture={
          handleLostPointerCapture
        }
      />

      <div
        className="wcos-oobe-cmd-content"
        hidden={mode === 'minimized'}
      >
        
        <OOBECommandPromptConsole
          active={mode !== 'minimized'}

          activationRequest={
            activationRequest
          }

          onExecuteCommand={
            onExecuteCommand
          }
        />
      </div>
    </section>
  )
}
