import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { mshellNames } from '../../core/mshell/mshell.policy'
import { stopCodes, type SystemFault } from '../../core/recovery'
import { useSystemStore } from '../../core/state/system.store'
import { isExpress } from './core/recovery.hooks'

/* A shell, or the core, that cannot start: the screen that Windows shows
   before trying again. */
export function StartupFailure({ fault }: { fault: SystemFault }) {
  const { t } = useTranslation('recovery')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const speed = isExpress() ? .45 : 1
    let count = 0
    let timer = window.setTimeout(advance, 1600 * speed)
    function advance() {
      count += 1
      if (count > 5) { useSystemStore.getState().failStart(); return }
      setProgress(count * 20)
      timer = window.setTimeout(advance, 800 * speed)
    }
    return () => window.clearTimeout(timer)
  }, [])

  return <main className="rc-stop" role="alert">
    <b aria-hidden="true">:(</b>
    <h1>{t('stop.title')}</h1>
    <p>{t('stop.progress', { percent: progress })}</p>
    <small>{t('stop.code')} {stopCodes[fault.level]}<br />{t('stop.source')} {fault.shell ? mshellNames[fault.shell] : 'Windows Core OS'}</small>
  </main>
}
