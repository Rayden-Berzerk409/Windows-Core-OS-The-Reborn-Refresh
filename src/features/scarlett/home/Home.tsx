import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Add24Regular, CalendarLtr24Regular, People24Regular } from '@fluentui/react-icons'

import mediaPlayer from '../../../assets/shells/scarlett/icons/media-player.webp'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { shellIcon } from '../../shell/core/shell.assets'
import { Glyph } from '../../gamepad/Glyph'
import { friends, isApp, isGame, type GameId } from '../core/scarlett.catalog'
import { useItemName } from '../core/scarlett.hooks'
import { useScarlettStore } from '../core/scarlett.store'
import { AppArt, Cover } from './Art'
import { TopBar } from './TopBar'

export function Tile({ id, caption, first }: { id: string; caption?: ReactNode; first?: boolean }) {
  const name = useItemName()(id)
  const running = useScarlettStore(state => state.running === id)
  const { launch } = useScarlettStore.getState()
  return (
    <button type="button" className="sc-tile" data-key={id} data-item={id} data-first={first} data-autofocus={first || undefined} aria-label={name} onClick={() => launch(id)}>
      {isGame(id) ? <Cover game={id} /> : isApp(id) && <AppArt app={id} />}
      {running && <i className="sc-running" />}
      <span>{caption ?? name}</span>
    </button>
  )
}

export function Promo({ id, title, body, art, badge, onClick }: { id: string; title: string; body?: string; art: ReactNode; badge?: string; onClick: () => void }) {
  return <button type="button" className="sc-promo" data-key={id} onClick={onClick}>{art}{badge && <em>{badge}</em>}<span><strong>{title}</strong>{body && <small>{body}</small>}</span></button>
}

const Flat = ({ tone, children }: { tone: string; children?: ReactNode }) => <span className="sc-flat" style={{ '--tone': tone } as React.CSSProperties}>{children}</span>

/* The home of the console: what was used last, and sections below it. */
export function Home() {
  const { t } = useTranslation(['scarlett', 'desktop'])
  const recent = useScarlettStore(state => state.recent)
  const running = useScarlettStore(state => state.running)
  const { go, launch } = useScarlettStore.getState()
  const local = useSystemStore(state => state.userAccount?.kind === 'local')
  const game = (id: GameId, body: string, badge?: string) =>
    <Promo key={id} id={`promo-${id}`} title={t(`games.${id}.title`)} body={body} badge={badge} art={<Cover game={id} />} onClick={() => go('game', id)} />

  return <>
    <TopBar />
    <div className="sc-home">
      <div className="sc-recent">{recent.map((id, index) => <Tile key={id} id={id} first={index === 0} />)}</div>
      <div className="sc-promos">
        <Promo id="promo-store" title={t('home.browse')} art={<Flat tone="#5d4a9c"><img src={shellIcon('store')} alt="" /></Flat>} onClick={() => go('store')} />
        {game('signal', t('home.new'))}
        {game('forest', t('games.forest.line'), 'GAME PASS')}
        {game('skate', t('home.today'))}
      </div>
      <p className="pad-hint sc-hints"><Glyph button="a" />{t(running ? 'hint.resume' : 'hint.select')}<Glyph button="menu" />{t('hint.options')}<Glyph button="y" />{t('hint.search')}<Glyph button="guide" />{t('hint.guide')}</p>
      <section><h2>Game Pass</h2>{local && <p>{t('home.local')}</p>}
        <div className="sc-row">{(['tide', 'forest', 'blocks', 'orbit', 'circuit'] as const).map(id => <button key={id} type="button" className="sc-poster" data-key={`gp-${id}`} data-item={id} aria-label={t(`games.${id}.title`)} onClick={() => go('game', id)}><Cover game={id} /><span>{t(`games.${id}.title`)}</span></button>)}</div></section>
      <section><h2>{t('home.fun')}</h2><div className="sc-promos">
        <Promo id="fun-edge" title="Microsoft Edge" body={t('home.edge')} art={<Flat tone="#0f6c8c"><img src={shellIcon('edge')} alt="" /></Flat>} onClick={() => launch('edge')} />
        <Promo id="fun-video" title={t('home.video')} body={t('home.soon')} art={<Flat tone="#a4373a"><img src={shellIcon('movies')} alt="" /></Flat>} onClick={() => go('store')} />
        <Promo id="fun-music" title={t('home.music')} body={t('home.soon')} art={<Flat tone="#a14f12"><img src={mediaPlayer} alt="" /></Flat>} onClick={() => go('store')} />
        <Promo id="fun-shell" title={t('desktop:mshell.title')} body={t('home.shells')} art={<AppArt app="experiences" />} onClick={() => useMShellUI.getState().open('overview')} />
      </div></section>
      <section><h2>{t('home.community')}</h2><div className="sc-promos">
        {friends.map(friend => friend.game && <Promo key={friend.tag} id={`friend-${friend.tag}`} title={friend.tag} body={t('home.playing', { game: t(`games.${friend.game}.title`) })}
          art={<Cover game={friend.game} />} onClick={() => go('game', friend.game)} />)}
        <Promo id="com-friends" title={t('guide.people')} body={t('home.friends')} art={<Flat tone="#0e5a34"><People24Regular /></Flat>} onClick={() => useScarlettStore.getState().update({ guide: 'people' })} />
        <Promo id="com-events" title={t('home.event')} body={t('home.eventBody')} art={<Flat tone="#24466f"><CalendarLtr24Regular /></Flat>} onClick={() => launch('circuit')} />
      </div></section>
      <button type="button" className="sc-button sc-more" data-key="customize" onClick={() => go('settings', 'personalization')}><Add24Regular />{t('home.customize')}</button>
    </div>
  </>
}
