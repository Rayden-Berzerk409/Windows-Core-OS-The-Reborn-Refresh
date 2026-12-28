import { useTranslation } from 'react-i18next'
import {
  LockClosed16Regular, Wifi120Regular, Wifi220Regular, Wifi320Regular, Wifi420Regular,
} from '@fluentui/react-icons'

import { useShellNetwork } from '../core/shell.hooks'
import { Switch } from './controls'

const signals = [Wifi420Regular, Wifi420Regular, Wifi320Regular, Wifi220Regular, Wifi120Regular]

export function NetworkList({ toggle = true }: { toggle?: boolean }) {
  const { t } = useTranslation('desktop')
  const network = useShellNetwork()

  return (
    <div className="x10-networks">
      {toggle && <Switch label={t('network.wifi')} checked={!!network.connection}
        disabled={network.busy}
        onChange={checked => checked ? network.join() : network.leave()} />}
      {network.networks.map(item => {
        const Icon = signals[item.signalStrength]
        const connected = network.connection?.networkId === item.id
        return (
          <button key={item.id} type="button" data-connected={connected} disabled={network.busy}
            onClick={() => connected ? network.leave() : network.join(item.id)}>
            <Icon />
            <span>{item.name}<small>{t(
              connected ? 'network.connected'
                : item.security === 'open' ? 'network.open' : 'network.secured',
            )}</small></span>
            {item.security !== 'open' && <LockClosed16Regular />}
          </button>
        )
      })}
      {!network.networks.length &&
        <button type="button" disabled={network.busy} onClick={network.scan}>
          <span>{t(network.busy ? 'network.searching' : 'network.search')}</span>
        </button>}
    </div>
  )
}
