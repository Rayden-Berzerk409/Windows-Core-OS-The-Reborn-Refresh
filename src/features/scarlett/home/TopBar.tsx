import { useTranslation } from 'react-i18next'
import { Battery524Regular, Library24Regular, MicOff20Regular, Search24Regular, Settings24Regular, StoreMicrosoft24Filled, Wifi124Regular, WifiOff24Regular } from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useGamepadStore } from '../../../core/gamepad/gamepad'
import { useSystemStore } from '../../../core/state/system.store'
import { useShellClock, useShellNetwork } from '../../shell/core/shell.hooks'
import { scoreOf, useScarlettStore, type ViewId } from '../core/scarlett.store'

const shortcuts: readonly (readonly [ViewId, React.ReactNode])[] = [
  ['library', <Library24Regular key="a" />], ['store', <StoreMicrosoft24Filled key="b" />], ['gamepass', <span key="c" className="sc-gamepass" />],
  ['search', <Search24Regular key="d" />], ['settings', <Settings24Regular key="e" />],
]

export function TopBar() {
  const { t } = useTranslation('scarlett')
  const { time } = useShellClock()
  const network = useShellNetwork()
  const name = useSystemStore(state => state.userAccount?.displayName)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const unlocked = useScarlettStore(state => state.unlocked)
  const pads = useGamepadStore(state => state.pads.length)
  const { go, update } = useScarlettStore.getState()

  return (
    <header className="sc-top">
      <button type="button" data-key="profile" onClick={() => update({ guide: 'people' })}>
        <img src={picture ?? defaultPicture} alt="" /><span><strong>{name}</strong><small><b>G</b> {scoreOf(unlocked)}</small></span>
      </button>
      <nav>{shortcuts.map(([id, icon]) => <button key={id} type="button" data-key={`top-${id}`} aria-label={t(`views.${id}`)} title={t(`views.${id}`)} onClick={() => go(id)}>{icon}</button>)}</nav>
      <p><MicOff20Regular />{pads > 0 && <Battery524Regular />}{network.connection ? <Wifi124Regular /> : <WifiOff24Regular />}<time>{time}</time></p>
    </header>
  )
}
