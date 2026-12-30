import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { useDesktopStore } from '../core/desktop.store'
import type { LeaveAction } from '../core/desktop.types'

export function PowerDialog({ action, onLeave }: { action: LeaveAction; onLeave: () => void }) {
  const { t } = useTranslation('desktop')
  const update = useDesktopStore(state => state.update)

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') update({ confirming: null })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [update])

  return (
    <div className="x10-dialog-backdrop">
      <section className="x10-dialog" role="alertdialog" aria-modal="true" aria-label={t(`power.${action}.title`)}>
        <h2>{t(`power.${action}.title`)}</h2>
        <p>{t(`power.${action}.question`)}</p>
        <footer>
          <button type="button" autoFocus data-restart="no" onClick={() => update({ confirming: null })}>{t('power.no')}</button>
          <button type="button" data-primary data-restart={action === 'restart' ? 'yes' : undefined} onClick={() => { onLeave(); update({ confirming: null, leaving: action }) }}>
            {t('power.yes')}
          </button>
        </footer>
      </section>
    </div>
  )
}
