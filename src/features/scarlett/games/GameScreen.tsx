import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { focusFirst } from '../../gamepad/focus'
import { Glyph } from '../../gamepad/Glyph'
import { readPad, rumble } from '../../../core/gamepad/gamepad'
import { usePadButtons } from '../../gamepad/pad.ui'
import { useScarlettStore } from '../core/scarlett.store'
import type { GameId } from '../core/scarlett.catalog'
import { games } from './games'

const WIDTH = 1280
const HEIGHT = 720

/* Runs a game while it is in front; otherwise it stays paused in memory. */
export function GameScreen({ game, shown, covered }: { game: GameId; shown: boolean; covered: boolean }) {
  const { t } = useTranslation('scarlett')
  const canvas = useRef<HTMLCanvasElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const { create, controls, first, best: top } = games[game]
  const [match, setMatch] = useState(() => create(useScarlettStore.getState().saves[game]))
  const [stage, setStage] = useState<'ready' | 'playing' | 'paused' | 'over'>('ready')
  const [score, setScore] = useState(0)
  const [won, setWon] = useState(false)
  const best = useScarlettStore(state => state.best[game] ?? 0)
  const { quit, record, unlock } = useScarlettStore.getState()
  const active = shown && !covered
  const playing = stage === 'playing'

  // Leaving the game pauses it: that is how Quick Resume finds it later.
  const [wasActive, setWasActive] = useState(active)
  if (wasActive !== active) { setWasActive(active); if (!active && playing) setStage('paused') }

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context || !active) return
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const seconds = Math.min(.05, (now - last) / 1000)
      last = now
      const scene = { width: WIDTH, height: HEIGHT, pad: readPad(), say: (key: string) => t(`play.say.${key}`) }
      if (playing) match.update(seconds, scene)
      match.draw(context, scene)
      if (playing && match.status.over) {
        const points = Math.round(match.status.score)
        rumble(.9, 380)
        setScore(points)
        setWon(match.status.won)
        setStage('over')
        record(game, points)
        unlock(first)
        if (match.status.won) unlock(top)
        return
      }
      if (playing && match.save && match.status.won) unlock(top)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      // A game without an end is saved every time it stops.
      if (!playing || !match.save || !match.status.score) return
      record(game, match.status.score, match.save())
      unlock(first)
    }
  }, [active, first, game, match, playing, record, t, top, unlock])

  // While playing, no button keeps the focus.
  useEffect(() => {
    if (!active) return
    if (!playing && panel.current) focusFirst(panel.current)
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }, [active, playing, stage])

  usePadButtons((button, phase) => {
    if (button === 'guide') return
    if (playing) {
      if (button === 'menu' && phase === 'down') setStage('paused')
      return true
    }
    // The menus of the game use the focus, as everywhere else.
    if (phase === 'down' && (button === 'b' || button === 'menu') && stage === 'paused') { setStage('playing'); return true }
    return ['x', 'y', 'view', 'menu', 'lb', 'rb'].includes(button)
  }, active)

  function again() {
    setMatch(create())
    setStage('playing')
  }

  return (
    <div className="sc-game" hidden={!shown} data-stage={stage} data-pad-free={(shown && playing) || undefined}>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-label={t(`games.${game}.title`)} />
      {!playing && <div className="sc-game-panel" ref={panel} inert={covered}>
        <h1>{stage === 'over' ? t(won ? 'play.won' : 'play.over') : stage === 'paused' ? t('play.paused') : t(`games.${game}.title`)}</h1>
        {stage === 'ready' && <p>{t(`play.aim.${game}`)}</p>}
        {stage === 'over' ? <p>{t('play.score', { score })} · {t('games.best', { score: Math.max(best, score) })}</p>
          : <ul>{controls.map(([button, key]) => <li key={key}><Glyph button={button} />{t(`play.${key}`)}</li>)}</ul>}
        {stage === 'over' ? <button type="button" className="sc-button" data-primary data-autofocus onClick={again}>{t('play.again')}</button>
          : <button type="button" className="sc-button" data-primary data-autofocus onClick={() => setStage('playing')}>{t(stage === 'paused' ? 'play.continue' : 'play.start')}</button>}
        {stage === 'paused' && <button type="button" className="sc-button" onClick={again}>{t('play.restart')}</button>}
        <button type="button" className="sc-button" onClick={quit}>{t('menu.quit')}</button>
        <small>{t(`play.keys.${game}`)}</small>
      </div>}
      {playing && <button type="button" className="sc-game-pause" tabIndex={-1} onClick={() => setStage('paused')}><Glyph button="menu" />{t('play.pause')}</button>}
    </div>
  )
}
