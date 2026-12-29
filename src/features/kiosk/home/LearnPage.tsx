import { useTranslation } from 'react-i18next'
import { ArrowRight20Regular } from '@fluentui/react-icons'

import { kioskIcon } from '../core/kiosk.assets'
import { useKioskStore } from '../core/kiosk.store'

/* Short lessons. One of them hides a door. */
export function LearnPage() {
  const { t } = useTranslation('kiosk')
  const { open, show } = useKioskStore.getState()
  const lessons = [
    { id: 'blinky', icon: 'github', run: () => open('github') },
    { id: 'digits', icon: 'mnist', run: () => open('mnist') },
    { id: 'kiosk', icon: 'settings', run: () => show('settings') },
    { id: 'door', icon: 'edge', run: () => open('edge') },
  ] as const

  return <>
    <h1>{t('pages.learn')}</h1>
    <div className="ki-lessons">{lessons.map(({ id, icon, run }) => <article key={id}>
      <img src={kioskIcon(icon)} alt="" /><h2>{t(`learn.${id}.title`)}</h2><p>{t(`learn.${id}.body`)}</p>
      <button type="button" className="ki-button" onClick={run}>{t(`learn.${id}.action`)}<ArrowRight20Regular /></button></article>)}
    </div>
    <p className="ki-small">{t('learn.about')}</p>
  </>
}
