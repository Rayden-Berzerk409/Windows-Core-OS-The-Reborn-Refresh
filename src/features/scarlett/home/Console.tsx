import { useEffect, useRef, useState } from 'react'

import { useGamepadStore } from '../../../core/gamepad/gamepad'
import { useSystemStore } from '../../../core/state/system.store'
import { focusElement, focusFirst } from '../../gamepad/focus'
import { XboxLogo } from '../../gamepad/XboxLogo'
import { usePadButtons } from '../../gamepad/pad.ui'
import { playSound } from '../../gamepad/sounds'
import { useMShellUI } from '../../mshell/mshell.ui'
import { ShellNotices } from '../../mshell/ShellNotices'
import { AchievementsView, GameHub, GamePassView, LibraryView, SearchView, StoreView } from '../apps/Views'
import { ScarlettEdge } from '../apps/ScarlettEdge'
import { SettingsView } from '../apps/SettingsView'
import { isGame, isPlayable } from '../core/scarlett.catalog'
import { rememberedFocus, useScarlettStore, type View } from '../core/scarlett.store'
import { GameScreen } from '../games/GameScreen'
import { AchievementToast } from './AchievementToast'
import { Guide } from './Guide'
import { Home } from './Home'
import { OptionsMenu } from './OptionsMenu'

function Page({ view }: { view: View }) {
  switch (view.id) {
    case 'home': return <Home />
    case 'library': return <LibraryView />
    case 'store': return <StoreView />
    case 'gamepass': return <GamePassView />
    case 'achievements': return <AchievementsView />
    case 'search': return <SearchView />
    case 'settings': return <SettingsView page={view.param} />
    case 'edge': return <ScarlettEdge address={view.param} />
    case 'game': return isGame(view.param) ? <GameHub game={view.param} /> : null
    default: return null
  }
}

/* A console left alone darkens the screen and then turns off, if asked to. */
function useIdle(enabled: boolean) {
  const sleep = useScarlettStore(state => state.sleep)
  const autoOff = useScarlettStore(state => state.autoOff)
  const [asleep, setAsleep] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let dim = 0
    let off = 0
    const wake = () => {
      setAsleep(false)
      window.clearTimeout(dim)
      window.clearTimeout(off)
      if (sleep) dim = window.setTimeout(() => setAsleep(true), 10 * 60_000)
      if (autoOff) off = window.setTimeout(() => useSystemStore.getState().powerShell('shutdown'), autoOff * 60_000)
    }
    wake()
    const stop = new AbortController()
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'wcos-pad']) window.addEventListener(type, wake, { signal: stop.signal })
    return () => { stop.abort(); window.clearTimeout(dim); window.clearTimeout(off) }
  }, [autoOff, enabled, sleep])
  return enabled && asleep
}

export function Console({ shown }: { shown: boolean }) {
  const view = useScarlettStore(state => state.view)
  const guide = useScarlettStore(state => state.guide)
  const menu = useScarlettStore(state => state.menu)
  const running = useScarlettStore(state => state.running)
  const { back, go, update } = useScarlettStore.getState()
  const page = useRef<HTMLDivElement>(null)
  const playing = view.id === 'play'
  const covered = guide !== null || menu !== null
  const asleep = useIdle(shown && !playing)

  const real = useGamepadStore(state => state.pads.length > 0)
  useEffect(() => { if (shown && real) useScarlettStore.getState().unlock('controller') }, [real, shown])

  // Every page starts at its first element, or where it was left.
  useEffect(() => {
    if (!shown || covered || playing) return
    const frame = requestAnimationFrame(() => {
      const root = page.current
      if (!root || root.contains(document.activeElement)) return
      const key = rememberedFocus(view)
      const kept = key ? root.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`) : null
      if (kept) focusElement(kept)
      else focusFirst(root)
    })
    return () => cancelAnimationFrame(frame)
  }, [covered, playing, shown, view])

  usePadButtons((button, phase) => {
    if (phase !== 'down') return button === 'guide'
    if (button === 'guide') {
      playSound('open')
      update({ guide: guide ? null : 'home', menu: null })
      return true
    }
    if (button === 'b' && (view.id !== 'home' || covered)) {
      if (covered) update({ guide: null, menu: null })
      else back()
      return true
    }
    if (covered || playing) return
    if (button === 'y') { go('search'); return true }
    if (button === 'view') { go('library'); return true }
    if (button === 'menu') {
      const target = document.activeElement?.closest<HTMLElement>('[data-item]')?.dataset.item
      if (target) update({ menu: target })
      return true
    }
  }, shown)

  return <>
    <div ref={page} className="sc-page" data-view={view.id} hidden={playing} inert={covered || playing}><Page key={`${view.id}:${view.param}`} view={view} /></div>
    {running && isPlayable(running) && <GameScreen key={running} game={running} shown={shown && playing} covered={covered} />}
    {guide && <Guide tab={guide} />}
    {menu && <OptionsMenu item={menu} />}
    <AchievementToast />
    {!playing && <ShellNotices aside={guide !== null} onSettings={() => go('settings', 'experiences')} />}
    {asleep && <div className="sc-asleep" />}
    {shown && <button type="button" className="sc-guide-button" tabIndex={-1} aria-label="Xbox" hidden={covered}
      onClick={() => { useMShellUI.getState().close(); update({ guide: 'home' }) }}><XboxLogo /></button>}
  </>
}
