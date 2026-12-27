
import {
  useEffect,
  useRef,
} from 'react'

import type {
  FormEvent,
  KeyboardEvent,
} from 'react'

import {
  COMMAND_INPUT_LIMIT,
  COMMAND_PROMPT,
  useCommandPromptConsole,
} from './useCommandPromptConsole'

import { useTranslation } from 'react-i18next'

import {
  interpretVirtualCommand,
} from '../../../../core/commands'

import {
  resolveCommandResponse,
} from './commandPrompt.responses'
import type {
  VirtualCommandExecutor,
} from '../../../../core/commands'
/* ========================================
   WCOS OOBE Command Prompt
   Console Surface V2.0
   ======================================== */


interface OOBECommandPromptConsoleProps {
  active?: boolean
  activationRequest?: number

  onExecuteCommand?: VirtualCommandExecutor
}



export function OOBECommandPromptConsole({
  active = true,
  activationRequest = 0,
  onExecuteCommand,
}: OOBECommandPromptConsoleProps) {

  const { t } = useTranslation('oobe')
  const inputRef =
    useRef<HTMLInputElement>(null)

  const consoleRef =
    useRef<HTMLDivElement>(null)

  const {
    input,
    output,

    updateInput,
    submitCommand,
    navigateHistory,
  } = useCommandPromptConsole()

  
useEffect(() => {
  if (active) {
    inputRef.current?.focus({
      preventScroll: true,
    })
  }
}, [active, activationRequest])


  useEffect(() => {
    if (!active) {
      return
    }

    const consoleElement =
      consoleRef.current

    if (consoleElement) {
      consoleElement.scrollTop =
        consoleElement.scrollHeight
    }
  }, [output, active])

  

function handleSubmit(
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault()

  if (!active) {
    return
  }

  const result =
    interpretVirtualCommand(input)

  const execution =
    result.status === 'recognized'
      ? onExecuteCommand?.(result)
      : undefined

  if (execution?.status === 'executed') {
    return
  }

  const response =
    resolveCommandResponse(
      result,
      t,
      execution,
    )

  submitCommand(response)
}



  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.nativeEvent.isComposing) {
      return
    }

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault()
        navigateHistory('previous')
        break

      case 'ArrowDown':
        event.preventDefault()
        navigateHistory('next')
        break
    }
  }

  function focusInput() {
    if (
      active &&
      !window.getSelection()?.toString()
    ) {
      inputRef.current?.focus({
        preventScroll: true,
      })
    }
  }

  return (
    <div
      ref={consoleRef}
      className="wcos-oobe-cmd-console"
      onClick={focusInput}
    >
      <div className="wcos-oobe-cmd-banner">
        <div>
          WCOS Virtual Command Environment
          [Version 1.0]
        </div>

        <div>
          Windows Core OS — The Reborn: Refresh
        </div>
      </div>

      <div
        className="wcos-oobe-cmd-output"
        role="log"
        aria-live="polite"
      >
        {output.map((line, index) => (
          <div
            key={index}
            className="wcos-oobe-cmd-output-line"
          >
            {line}
          </div>
        ))}
      </div>

      <form
        className="wcos-oobe-cmd-prompt-line"
        onSubmit={handleSubmit}
      >
        <label htmlFor="wcos-oobe-cmd-input">
          {COMMAND_PROMPT}
        </label>

        <input
          ref={inputRef}
          id="wcos-oobe-cmd-input"
          className="wcos-oobe-cmd-input"

          type="text"
          value={input}

          aria-label={t('commandPrompt.inputLabel')}

          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}

          maxLength={COMMAND_INPUT_LIMIT}
          disabled={!active}

          onChange={(event) => {
            updateInput(event.target.value)
          }}

          onKeyDown={handleKeyDown}
        />
      </form>
    </div>
  )
}
