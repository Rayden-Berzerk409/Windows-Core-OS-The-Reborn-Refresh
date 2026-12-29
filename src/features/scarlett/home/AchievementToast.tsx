import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Trophy24Filled } from '@fluentui/react-icons'

import { achievements } from '../core/scarlett.catalog'
import { useScarlettStore } from '../core/scarlett.store'

/* The notice opens from its circle, as on the console. */
export function AchievementToast() {
  const { t } = useTranslation('scarlett')
  const id = useScarlettStore(state => state.toasts[0])
  useEffect(() => {
    if (!id) return
    const timer = window.setTimeout(() => useScarlettStore.getState().dismiss(), 6000)
    return () => window.clearTimeout(timer)
  }, [id])
  if (!id) return null
  return (
    <div key={id} className="sc-toast" role="status">
      <i><Trophy24Filled /></i>
      <p><strong>{t('achievements.unlocked')}</strong><span><b>G</b> {achievements[id]} – {t(`achievements.${id}.title`)}</span></p>
    </div>
  )
}
