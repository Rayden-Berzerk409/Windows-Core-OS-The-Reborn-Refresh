import { useMemo } from 'react'

import { identityOf } from '../../../../core/account'
import { mshellNames } from '../../../../core/mshell/mshell.policy'
import { useSystemStore } from '../../../../core/state/system.store'

/* Fictional devices, newest backup first. */
const simulatedBackups = (owner: string) => [
  { name: 'REBORN-PC', daysAgo: 1 },
  { name: 'WCOS-STUDIO', daysAgo: 30 },
  { name: `${owner}-BOOK`, daysAgo: 178 },
]

export interface Backup { readonly name: string; readonly daysAgo: number; readonly shells?: string }

/* After a clean installation, the computer that Core Recovery erased is the
   first one: its shells come back from the account. */
export function useBackups(): readonly Backup[] {
  const previous = useSystemStore(state => state.previousInstallation)
  const userName = useSystemStore(state => state.preferences.userName)
  const language = useSystemStore(state => state.preferences.displayLanguage)
  return useMemo(() => {
    // Windows limits the names of the computers to fifteen characters.
    const owner = identityOf(identityOf(userName, language).displayName.split(/\s+/)[0], language).alias
    const backups = simulatedBackups(owner.replace(/[^a-z0-9]/g, '').slice(0, 10).toUpperCase())
    return previous ? [
      { name: previous.deviceName, daysAgo: 0, shells: previous.shells.map(id => mshellNames[id]).join(', ') },
      ...backups.filter(item => item.name !== previous.deviceName),
    ] : backups
  }, [previous, userName, language])
}

const DAY_MS = 86_400_000

export function formatBackupDate(daysAgo: number, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long' })
    .format(Date.now() - daysAgo * DAY_MS)
}
