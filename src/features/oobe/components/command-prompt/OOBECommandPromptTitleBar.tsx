
import type {
  PointerEventHandler,
} from 'react'

import type {
  CommandPromptWindowMode,
} from './useCommandPromptWindow'

/* ========================================
   WCOS OOBE Command Prompt
   Window Title Bar V1.1
   ======================================== */

interface OOBECommandPromptTitleBarProps {
  title: string

  mode: CommandPromptWindowMode

  minimizeLabel: string
  maximizeLabel: string
  restoreLabel: string
  closeLabel: string

  onMinimize: () => void
  onMaximize: () => void
  onClose: () => void

  onPointerDown:
    PointerEventHandler<HTMLDivElement>

  onPointerMove:
    PointerEventHandler<HTMLDivElement>

  onPointerEnd:
    PointerEventHandler<HTMLDivElement>

  onLostPointerCapture: () => void
}

export function OOBECommandPromptTitleBar({
  title,
  mode,

  minimizeLabel,
  maximizeLabel,
  restoreLabel,
  closeLabel,

  onMinimize,
  onMaximize,
  onClose,

  onPointerDown,
  onPointerMove,
  onPointerEnd,
  onLostPointerCapture,
}: OOBECommandPromptTitleBarProps) {
  const minimized =
    mode === 'minimized'

  const maximized =
    mode === 'maximized'

  const maximizeActionLabel =
    minimized || maximized
      ? restoreLabel
      : maximizeLabel

  return (
    <div className="wcos-oobe-cmd-title-bar">
      <div
        className="wcos-oobe-cmd-title-content"

        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}

        onLostPointerCapture={
          onLostPointerCapture
        }

        onDoubleClick={onMaximize}
      >
        <svg
          className="wcos-oobe-cmd-icon"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <rect
            x="1"
            y="2"
            width="14"
            height="12"
            fill="#111111"
            stroke="#808080"
          />

          <path
            d="M1 4 H15"
            stroke="#b0b0b0"
          />

          <path
            d="M3 6 L6 8.5 L3 11 M8 11 H12"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1"
          />
        </svg>

        <span className="wcos-oobe-cmd-title">
          {title}
        </span>
      </div>

      <div className="wcos-oobe-cmd-window-controls">
        {!minimized && (
          <button
            type="button"
            className="wcos-oobe-cmd-window-button"
            data-action="minimize"
            aria-label={minimizeLabel}
            title={minimizeLabel}
            onClick={onMinimize}
          >
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
            >
              <path
                d="M2 6 H10"
                stroke="currentColor"
              />
            </svg>
          </button>
        )}

        <button
          type="button"
          className="wcos-oobe-cmd-window-button"
          data-action="maximize"
          aria-label={maximizeActionLabel}
          title={maximizeActionLabel}
          onClick={onMaximize}
        >
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
          >
            {maximized ? (
              <g
                fill="none"
                stroke="currentColor"
              >
                <path
                  d="M4 3 V1.5 H10.5 V8 H9"
                />

                <rect
                  x="1.5"
                  y="4"
                  width="7"
                  height="6.5"
                />
              </g>
            ) : (
              <rect
                x="2"
                y="2"
                width="8"
                height="8"
                fill="none"
                stroke="currentColor"
              />
            )}
          </svg>
        </button>

        <button
          type="button"
          className="wcos-oobe-cmd-window-button"
          data-action="close"
          aria-label={closeLabel}
          title={closeLabel}
          onClick={onClose}
        >
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
          >
            <path
              d="M2 2 L10 10 M10 2 L2 10"
              stroke="currentColor"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
