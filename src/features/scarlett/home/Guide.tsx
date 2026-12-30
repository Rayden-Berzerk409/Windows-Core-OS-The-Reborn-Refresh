import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowCounterclockwise24Regular, Home24Regular, Library24Regular, LockClosed24Regular, People24Regular, Person24Regular, Power24Regular,
  Search24Regular, Settings24Regular, Speaker224Regular, StoreMicrosoft24Filled, Trophy24Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { focusFirst } from '../../gamepad/focus'
import { Glyph } from '../../gamepad/Glyph'
import { usePadButtons } from '../../gamepad/pad.ui'
import { playSound } from '../../gamepad/sounds'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { achievementIds, achievements, friends } from '../core/scarlett.catalog'
import { useItemName } from '../core/scarlett.hooks'
import { scoreOf, useScarlettStore, type GuideTab } from '../core/scarlett.store'
import { Cover } from './Art'

const tabs: Record<GuideTab, React.ReactNode> = {
  people: <People24Regular />, home: <Home24Regular />, achievements: <Trophy24Regular />, power: <Person24Regular />,
}
const order = Object.keys(tabs) as GuideTab[]

/* The panel of the Xbox button, on top of whatever is open. */
export function Guide({ tab }: { tab: GuideTab }) {
  const { t } = useTranslation(['scarlett', 'desktop'])
  const nameOf = useItemName()
  const running = useScarlettStore(state => state.running)
  const recent = useScarlettStore(state => state.recent)
  const unlocked = useScarlettStore(state => state.unlocked)
  const name = useSystemStore(state => state.userAccount?.displayName)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const volume = useDesktopStore(state => state.volume)
  const { go, launch, quit, update } = useScarlettStore.getState()
  const { lockShell, powerShell } = useSystemStore.getState()
  const panel = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => { if (body.current) focusFirst(body.current) }, [tab])

  const move = (step: number) => { playSound('move'); update({ guide: order[(order.indexOf(tab) + step + order.length) % order.length] }) }
  usePadButtons((button, phase) => {
    if (button !== 'lb' && button !== 'rb') return
    if (phase === 'down') move(button === 'lb' ? -1 : 1)
    return true
  })

  const item = (icon: React.ReactNode, label: string, onClick: () => void, first?: boolean) =>
    <button type="button" data-autofocus={first || undefined} onClick={onClick}>{icon}<span>{label}</span></button>

  return (
    <div className="sc-guide-scrim" onClick={() => update({ guide: null })}>
      <div ref={panel} className="sc-guide" data-pad-scope role="dialog" aria-modal="true" aria-label={t('hint.guide')} onClick={event => event.stopPropagation()}>
        <nav role="tablist"><button type="button" tabIndex={-1} aria-label="LB" onClick={() => move(-1)}><Glyph button="lb" /></button>
          {order.map(id => <button key={id} type="button" role="tab" tabIndex={-1} aria-selected={tab === id} aria-label={t(`guide.${id}`)} onClick={() => update({ guide: id })}>{tabs[id]}</button>)}
          <button type="button" tabIndex={-1} aria-label="RB" onClick={() => move(1)}><Glyph button="rb" /></button></nav>
        <h2>{t(`guide.${tab}`)}</h2>
        <div ref={body} key={tab} className="sc-guide-body">
          {tab === 'home' && <>
            {item(<Home24Regular />, t('guide.start'), () => go('home'), !running)}
            {running && <div className="sc-guide-game"><button type="button" data-autofocus onClick={() => launch(running)}><Cover game={running} /><span>{nameOf(running)}<small>{t('guide.paused')}</small></span></button>
              <button type="button" onClick={quit}>{t('menu.quit')}</button></div>}
            {item(<Library24Regular />, t('views.library'), () => go('library'))}
            {recent.filter(id => id !== running).slice(0, 3).map(id => <button key={id} type="button" onClick={() => launch(id)}><i /><span>{nameOf(id)}</span></button>)}
            {item(<WindowMultipleSwap20Regular />, t('desktop:mshell.title'), () => { update({ guide: null }); useMShellUI.getState().open('overview') })}
            <label className="sc-guide-volume"><Speaker224Regular /><span>{t('guide.volume')}</span><input type="range" min={0} max={100} value={volume}
              onChange={event => useDesktopStore.getState().update({ volume: Number(event.target.value) })} /><b>{volume}</b></label>
            {item(<Search24Regular />, t('views.search'), () => go('search'))}
            {item(<StoreMicrosoft24Filled />, t('views.store'), () => go('store'))}
            {item(<Settings24Regular />, t('views.settings'), () => go('settings'))}
          </>}
          {tab === 'people' && <>
            {friends.map(friend => <button key={friend.tag} type="button" onClick={() => friend.game ? go('game', friend.game) : undefined}>
              <i className="sc-friend" data-online={!!friend.game} style={{ background: friend.color }}>{friend.tag[0]}</i>
              <span>{friend.tag}<small>{friend.game ? t('home.playing', { game: nameOf(friend.game) }) : t('guide.offline')}</small></span></button>)}
            <p>{t('guide.fictional')}</p>
          </>}
          {tab === 'achievements' && <>
            <p className="sc-guide-score"><b>G</b>{scoreOf(unlocked)}<small>{t('achievements.count', { count: unlocked.length, total: achievementIds.length })}</small></p>
            {achievementIds.map(id => <div key={id} className="sc-guide-achievement" data-done={unlocked.includes(id)}><Trophy24Regular /><span>{t(`achievements.${id}.title`)}<small>{t(`achievements.${id}.body`)}</small></span><b>{achievements[id]}</b></div>)}
            {item(<Trophy24Regular />, t('guide.all'), () => go('achievements'))}
          </>}
          {tab === 'power' && <>
            <p className="sc-guide-me"><img src={picture ?? defaultPicture} alt="" /><strong>{name}</strong></p>
            {item(<LockClosed24Regular />, t('guide.lock'), () => lockShell())}
            <div data-restart="ask">{item(<ArrowCounterclockwise24Regular />, t('guide.restart'), () => powerShell('restart'))}</div>
            {item(<Power24Regular />, t('guide.off'), () => powerShell('shutdown'))}
            {item(<Settings24Regular />, t('settings.pages.personalization'), () => go('settings', 'personalization'))}
          </>}
        </div>
        <footer className="pad-hint"><Glyph button="a" />{t('hint.select')}<Glyph button="b" />{t('hint.back')}</footer>
      </div>
    </div>
  )
}
