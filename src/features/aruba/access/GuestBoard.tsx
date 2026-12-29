import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckmarkCircle24Regular, Person24Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { Whiteboard } from '../apps/Whiteboard'
import { useArubaStore } from '../core/aruba.store'
import type { Board } from '../core/aruba.types'

/* Drawing needs no account. Nothing else of the board can be reached. */
export function GuestBoard({ board }: { board: Board }) {
  const { t } = useTranslation('aruba')
  const { update } = useArubaStore.getState()
  const [asking, setAsking] = useState(false)
  const leave = () => board.items.length ? setAsking(true) : update({ guest: null })

  return (
    <div className="aruba-guest">
      <header>
        <strong>{t('guest.title')}</strong><span>{t('guest.body')}</span>
        <button type="button" onClick={() => { update({ pending: null }); useSystemStore.getState().showShellSignIn() }}><Person24Regular />{t('guest.signIn')}</button>
        <button type="button" onClick={leave}><CheckmarkCircle24Regular />{t('end.action')}</button>
      </header>
      <Whiteboard board={board} name={t('guest.title')} onChange={guest => update({ guest })} />
      {asking && <div className="aruba-smoke"><div className="aruba-dialog" role="alertdialog" aria-label={t('guest.erase')}>
        <div><h2>{t('guest.erase')}</h2><p>{t('guest.eraseBody')}</p></div>
        <footer>
          <button type="button" onClick={() => update({ guest: null })}>{t('guest.eraseYes')}</button>
          <button type="button" data-primary autoFocus onClick={() => setAsking(false)}>{t('end.cancel')}</button>
        </footer>
      </div></div>}
    </div>
  )
}
