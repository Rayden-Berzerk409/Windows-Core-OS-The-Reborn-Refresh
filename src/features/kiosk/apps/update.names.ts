import { useTranslation } from 'react-i18next'

import { mshellNames } from '../../../core/mshell/mshell.policy'
import type { ShellId } from '../../../core/types/system.types'

export function useUpdateName() {
  const { t } = useTranslation('kiosk')
  return (id: string) => id.startsWith('shell-')
    ? t('update.items.shell', { shell: mshellNames[id.slice(6) as ShellId] }) : t(`update.items.${id}`)
}
