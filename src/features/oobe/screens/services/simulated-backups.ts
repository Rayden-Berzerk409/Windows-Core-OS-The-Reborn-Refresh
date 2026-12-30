import { useMemo } from 'react'

import { mshellNames } from '../../../../core/mshell/mshell.policy'
import { useSystemStore } from '../../../../core/state/system.store'

/* Fictional devices, newest backup first. */
const simulatedBackups = [
  { name: 'REBORN-PC', daysAgo: 1 },
  { name: 'WCOS-STUDIO', daysAgo: 30 },
  { name: 'PHANTOM-BOOK', daysAgo: 178 },
] as const

export interface Backup { readonly name: string; readonly daysAgo: number; readonly shells?: string }

/* After a clean installation, the computer that Core Recovery erased is the
   first one: its shells come back from the account. */
export function useBackups(): readonly Backup[] {
  const previous = useSystemStore(state => state.previousInstallation)
  return useMemo(() => previous ? [
    { name: previous.deviceName, daysAgo: 0, shells: previous.shells.map(id => mshellNames[id]).join(', ') },
    ...simulatedBackups.filter(item => item.name !== previous.deviceName),
  ] : simulatedBackups, [previous])
}

const DAY_MS = 86_400_000

export function formatBackupDate(daysAgo: number, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long' })
    .format(Date.now() - daysAgo * DAY_MS)
}
