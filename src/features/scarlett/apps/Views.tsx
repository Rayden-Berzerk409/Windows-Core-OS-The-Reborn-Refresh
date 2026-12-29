import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Checkmark24Filled, LockClosed24Regular, Play24Filled, Trophy24Filled } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { Glyph } from '../../gamepad/Glyph'
import { usePadButtons } from '../../gamepad/pad.ui'
import { achievementIds, achievements, achievementsOf, appIds, gameIds, gameSize, isPlayable, type GameId } from '../core/scarlett.catalog'
import { useItemName } from '../core/scarlett.hooks'
import { scoreOf, useScarlettStore } from '../core/scarlett.store'
import { shellIcon } from '../../shell/core/shell.assets'
import { AppArt, Cover } from '../home/Art'
import { Promo, Tile } from '../home/Home'
import { TopBar } from '../home/TopBar'

const DISK = 802
const sum = (list: readonly GameId[]) => list.reduce((total, id) => total + gameSize[id], 0)

export function Sided({ title, tabs, tab, onTab, children, foot }: {
  title: string; tabs: Readonly<Record<string, string>>; tab: string; onTab: (tab: string) => void; children: ReactNode; foot?: ReactNode
}) {
  const ids = Object.keys(tabs)
  // LB and RB go through the sections without leaving the content.
  usePadButtons((button, phase) => {
    if (button !== 'lb' && button !== 'rb') return
    if (phase === 'down') onTab(ids[(ids.indexOf(tab) + (button === 'lb' ? -1 : 1) + ids.length) % ids.length])
    return true
  })
  return <div className="sc-sided">
    <aside><h1>{title}</h1>
      <nav>{ids.map(id => <button key={id} type="button" data-key={`tab-${id}`} data-autofocus={tab === id || undefined} aria-current={tab === id} onClick={() => onTab(id)}>{tabs[id]}</button>)}</nav>
      {foot}</aside>
    <section key={tab} data-pad-scroll>{children}</section>
  </div>
}

export function LibraryView() {
  const { t } = useTranslation('scarlett')
  const [tab, setTab] = useState('games')
  const used = sum(gameIds)
  return <Sided title={t('views.library')} tab={tab} onTab={setTab}
    tabs={{ games: t('library.games'), apps: t('library.apps'), manage: t('library.manage') }}
    foot={<div className="sc-disk"><i style={{ '--used': used / DISK } as React.CSSProperties} /><p>{t('library.free', { free: Math.round(DISK - used), total: DISK })}</p></div>}>
    {tab === 'games' && <><h2>{t('library.games')} <small>{gameIds.length}</small></h2><div className="sc-tiles">{gameIds.map(id => <Tile key={id} id={id} />)}</div></>}
    {tab === 'apps' && <><h2>{t('library.apps')} <small>{appIds.length - 1}</small></h2><div className="sc-tiles">{appIds.filter(id => id !== 'library').map(id => <Tile key={id} id={id} />)}</div></>}
    {tab === 'manage' && <><h2>{t('library.manage')}</h2>
      <div className="sc-list">{gameIds.map(id => <button key={id} type="button" data-key={id} data-item={id} onClick={() => useScarlettStore.getState().go('game', id)}>
        <Cover game={id} /><span>{t(`games.${id}.title`)}<small>{t(`games.${id}.genre`)}</small></span><b>{gameSize[id]} GB</b></button>)}</div></>}
  </Sided>
}

export function StoreView() {
  const { t } = useTranslation('scarlett')
  const { go } = useScarlettStore.getState()
  return <><TopBar /><div className="sc-store" data-pad-scroll>
    <h1>{t('views.store')}</h1><p>{t('store.demo')}</p>
    <button type="button" className="sc-hero" data-key="hero" data-autofocus onClick={() => go('game', 'circuit')}><Cover game="circuit" />
      <span><em>{t('store.featured')}</em><strong>{t('games.circuit.title')}</strong><small>{t('games.circuit.line')}</small></span></button>
    <h2>{t('store.all')}</h2>
    <div className="sc-row">{gameIds.map(id => <button key={id} type="button" className="sc-poster" data-key={id} data-item={id} aria-label={t(`games.${id}.title`)} onClick={() => go('game', id)}><Cover game={id} /><span>{t(`games.${id}.title`)}<small>{t(isPlayable(id) ? 'store.playable' : 'store.concept')}</small></span></button>)}</div>
  </div></>
}

export function GamePassView() {
  const { t } = useTranslation('scarlett')
  const local = useSystemStore(state => state.userAccount?.kind === 'local')
  const { go } = useScarlettStore.getState()
  return <><TopBar /><div className="sc-store" data-pad-scroll>
    <div className="sc-pass"><AppArt app="gamepass" /><div><h1>Game Pass</h1><p>{t(local ? 'home.local' : 'gamepass.body')}</p><small>{t('gamepass.demo')}</small></div></div>
    <h2>{t('gamepass.popular')}</h2>
    <div className="sc-row">{(['circuit', 'tide', 'forest', 'blocks', 'orbit'] as const).map(id => <button key={id} type="button" className="sc-poster" data-key={id} data-item={id} aria-label={t(`games.${id}.title`)} onClick={() => go('game', id)}><Cover game={id} /><span>{t(`games.${id}.title`)}</span></button>)}</div>
    <h2>{t('gamepass.soon')}</h2>
    <div className="sc-promos">{(['signal', 'skate'] as const).map(id => <Promo key={id} id={`soon-${id}`} title={t(`games.${id}.title`)} body={t(`games.${id}.line`)} art={<Cover game={id} />} onClick={() => go('game', id)} />)}</div>
  </div></>
}

export function GameHub({ game }: { game: GameId }) {
  const { t } = useTranslation('scarlett')
  const running = useScarlettStore(state => state.running === game)
  const unlocked = useScarlettStore(state => state.unlocked)
  const best = useScarlettStore(state => state.best[game])
  const { play } = useScarlettStore.getState()
  const list = achievementsOf[game] ?? []
  const playable = isPlayable(game)
  return <div className="sc-hub">
    <div className="sc-hub-art"><Cover game={game} /></div>
    <div className="sc-hub-info">
      <h1>{t(`games.${game}.title`)}</h1><p>{t(`games.${game}.genre`)} · {gameSize[game]} GB</p>
      <p>{t(`games.${game}.line`)}</p>
      {playable ? <button type="button" className="sc-button" data-primary data-autofocus onClick={() => play(game)}><Play24Filled />{t(running ? 'menu.resume' : 'menu.play')}</button>
        : <><button type="button" className="sc-button" data-autofocus aria-disabled="true"><LockClosed24Regular />{t('store.concept')}</button><p>{t('store.conceptBody')}</p></>}
      {best !== undefined && <p>{t('games.best', { score: best })}</p>}
      {list.map(id => <div key={id} className="sc-guide-achievement" data-done={unlocked.includes(id)}><Trophy24Filled /><span>{t(`achievements.${id}.title`)}<small>{t(`achievements.${id}.body`)}</small></span><b>{achievements[id]}</b></div>)}
      <p className="pad-hint"><Glyph button="b" />{t('hint.back')}</p>
    </div>
  </div>
}

export function AchievementsView() {
  const { t } = useTranslation('scarlett')
  const unlocked = useScarlettStore(state => state.unlocked)
  const total = Object.values(achievements).reduce((all, value) => all + value, 0)
  return <><TopBar /><div className="sc-store" data-pad-scroll>
    <h1>{t('views.achievements')}</h1>
    <p className="sc-guide-score"><b>G</b>{scoreOf(unlocked)} <small>/ {total}</small></p>
    <div className="sc-medals">{achievementIds.map((id, index) => <button key={id} type="button" data-key={id} data-autofocus={!index || undefined} data-done={unlocked.includes(id)}>
      <i>{unlocked.includes(id) ? <Checkmark24Filled /> : <LockClosed24Regular />}</i><span><strong>{t(`achievements.${id}.title`)}</strong><small>{t(`achievements.${id}.body`)}</small></span><b><span>G</span> {achievements[id]}</b></button>)}</div>
  </div></>
}

export function SearchView() {
  const { t } = useTranslation('scarlett')
  const [text, setText] = useState('')
  const nameOf = useItemName()
  const { go } = useScarlettStore.getState()
  const plain = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase()
  const found = [...gameIds, ...appIds].filter(id => plain(nameOf(id)).includes(plain(text.trim())))
  return <div className="sc-search">
    <h1>{t('views.search')}</h1>
    <input data-autofocus type="search" value={text} placeholder={t('search.placeholder')} aria-label={t('search.placeholder')} onChange={event => setText(event.target.value)} />
    <h2>{t(text.trim() ? 'search.results' : 'search.suggested')}</h2>
    <div className="sc-tiles">{found.map(id => <Tile key={id} id={id} />)}</div>
    {text.trim() && <button type="button" className="sc-button" onClick={() => go('edge', text.trim())}><img src={shellIcon('edge')} alt="" />{t('search.web', { text: text.trim() })}</button>}
  </div>
}
