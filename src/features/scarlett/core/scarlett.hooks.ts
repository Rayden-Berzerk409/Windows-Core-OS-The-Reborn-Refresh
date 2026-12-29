import { useTranslation } from 'react-i18next'

import { isGame } from './scarlett.catalog'

/* Name of a game or an application. */
export function useItemName() {
  const { t } = useTranslation(['scarlett', 'desktop'])
  return (id: string) => id === 'experiences' ? t('desktop:mshell.title') : isGame(id) ? t(`games.${id}.title`) : t(`views.${id}`)
}
