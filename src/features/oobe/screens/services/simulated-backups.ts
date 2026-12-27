/* Fictional devices, newest backup first. */
export const simulatedBackups = [
  { name: 'REBORN-PC', daysAgo: 1 },
  { name: 'WCOS-STUDIO', daysAgo: 30 },
  { name: 'PHANTOM-BOOK', daysAgo: 178 },
] as const

const DAY_MS = 86_400_000

export function formatBackupDate(daysAgo: number, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long' })
    .format(Date.now() - daysAgo * DAY_MS)
}
