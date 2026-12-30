import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Checkmark20Regular, LockClosed16Regular, PlugConnected20Regular, Wifi120Regular } from '@fluentui/react-icons'

import { useShellNetwork } from '../../shell/core/shell.hooks'

export function NetworkPicker() {
  const { t } = useTranslation('desktop')
  const { busy, connection, networks, join, leave, scan } = useShellNetwork()
  const empty = !networks.length
  useEffect(() => { if (empty) scan() // The list of the environment starts empty.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <div className="rc-networks" aria-busy={busy}>
    {empty && <p role="status">{t('network.searching')}</p>}
    {networks.map(item => {
      const connected = connection?.networkId === item.id
      return <button key={item.id} type="button" disabled={busy} data-connected={connected} onClick={() => connected ? leave() : join(item.id)}>
        {item.interfaceType === 'ethernet' ? <PlugConnected20Regular /> : <Wifi120Regular />}
        <span>{item.name}<small>{t(connected ? 'network.connected' : item.security === 'open' ? 'network.open' : 'network.secured')}</small></span>
        {connected ? <Checkmark20Regular /> : item.security !== 'open' && <LockClosed16Regular />}
      </button>
    })}
  </div>
}
