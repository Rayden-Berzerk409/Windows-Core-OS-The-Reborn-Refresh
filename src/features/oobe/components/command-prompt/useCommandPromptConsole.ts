
import { useState } from 'react'

/* ========================================
   WCOS Command Prompt
   Console Input & Output Engine V1.0
   ======================================== */

export const COMMAND_INPUT_LIMIT = 512

const COMMAND_HISTORY_LIMIT = 100
const CONSOLE_OUTPUT_LIMIT = 500

export const COMMAND_PROMPT =
  'C:\\Windows\\System32>'

interface ConsoleState {
  input: string
  output: string[]
  history: string[]
  historyIndex: number
  draft: string
}

function createInitialConsoleState(): ConsoleState {
  return {
    input: '',
    output: [],
    history: [],
    historyIndex: 0,
    draft: '',
  }
}

export function useCommandPromptConsole() {
  const [state, setState] =
    useState<ConsoleState>(
      createInitialConsoleState,
    )

  function updateInput(value: string) {
    setState((current) => {
      const input = value.slice(
        0,
        COMMAND_INPUT_LIMIT,
      )

      return {
        ...current,
        input,
        draft: input,
        historyIndex: current.history.length,
      }
    })
  }

  function submitCommand(
    response: readonly string[] = [],
  ) {
    setState((current) => {
      const command = current.input

      const hasCommand =
        command.trim().length > 0

      const history = hasCommand
        ? [...current.history, command].slice(
            -COMMAND_HISTORY_LIMIT,
          )
        : current.history

      const output = [
        ...current.output,
        `${COMMAND_PROMPT}${command}`,
        ...response,
      ].slice(-CONSOLE_OUTPUT_LIMIT)

      return {
        input: '',
        output,
        history,
        historyIndex: history.length,
        draft: '',
      }
    })
  }

  function navigateHistory(
    direction: 'previous' | 'next',
  ) {
    setState((current) => {
      if (current.history.length === 0) {
        return current
      }

      const historyIndex =
        direction === 'previous'
          ? Math.max(
              0,
              current.historyIndex - 1,
            )
          : Math.min(
              current.history.length,
              current.historyIndex + 1,
            )

      if (
        historyIndex === current.historyIndex
      ) {
        return current
      }

      const draft =
        current.historyIndex ===
        current.history.length
          ? current.input
          : current.draft

      const input =
        historyIndex === current.history.length
          ? draft
          : current.history[historyIndex] ?? ''

      return {
        ...current,
        input,
        historyIndex,
        draft,
      }
    })
  }

  return {
    input: state.input,
    output: state.output,

    updateInput,
    submitCommand,
    navigateHistory,
  }
}
