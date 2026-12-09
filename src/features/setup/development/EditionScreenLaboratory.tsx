
import { useState } from 'react'

import type {
  ShellId,
} from '../../../core/types/system.types'

import {
  shellMetadataList,
} from '../../../core/shells'

import {
  EditionScreen,
} from '../screens/EditionScreen'

const allShells = shellMetadataList.map(
  shell => shell.id
)

export default function EditionScreenLaboratory() {
  const [selectedShell, setSelectedShell] =
    useState<ShellId>('windows-10x')

  const [individual, setIndividual] =
    useState(false)

  const [disabled, setDisabled] =
    useState(false)

  const availableShells = individual
    ? [selectedShell]
    : allShells

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        width: '100%',
      }}
    >
      <EditionScreen
        availableShells={availableShells}
        selectedShell={selectedShell}
        onShellChange={setSelectedShell}
        disabled={disabled}
      />

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <label>
          <input
            type="checkbox"
            checked={individual}
            onChange={event =>
              setIndividual(event.target.checked)
            }
          />
          {' Individual license'}
        </label>

        <label>
          <input
            type="checkbox"
            checked={disabled}
            onChange={event =>
              setDisabled(event.target.checked)
            }
          />
          {' Disabled'}
        </label>
      </div>

      <small>
        Selected shell: {selectedShell}
      </small>
    </div>
  )
}
