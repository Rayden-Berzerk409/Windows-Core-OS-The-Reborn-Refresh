import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { focusFirst } from '../../gamepad/focus'
import { isGame, isPlayable } from '../core/scarlett.catalog'
import { useItemName } from '../core/scarlett.hooks'
import { useScarlettStore } from '../core/scarlett.store'

/* The menu button over a game or an application. */
export function OptionsMenu({ item }: { item: string }) {
  const { t } = useTranslation('scarlett')
  const name = useItemName()(item)
  const running = useScarlettStore(state => state.running === item)
  const menu = useRef<HTMLDivElement>(null)
  const { go, launch, quit, update } = useScarlettStore.getState()
  useEffect(() => { if (menu.current) focusFirst(menu.current) }, [])

  return (
    <div className="sc-scrim" onClick={() => update({ menu: null })}>
      <div ref={menu} className="sc-menu" data-pad-scope role="menu" aria-label={name} onClick={event => event.stopPropagation()}>
        <h2>{name}</h2>
        <button type="button" role="menuitem" onClick={() => launch(item)}>{t(running ? 'menu.resume' : isGame(item) && isPlayable(item) ? 'menu.play' : 'menu.open')}</button>
        {running && <button type="button" role="menuitem" onClick={quit}>{t('menu.quit')}</button>}
        {isGame(item) && <button type="button" role="menuitem" onClick={() => go('game', item)}>{t('menu.details')}</button>}
        <button type="button" role="menuitem" onClick={() => go('library')}>{t('menu.library')}</button>
        <button type="button" role="menuitem" onClick={() => update({ menu: null })}>{t('hint.back')}</button>
      </div>
    </div>
  )
}
