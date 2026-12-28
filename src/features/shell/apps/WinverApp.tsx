import { useTranslation } from 'react-i18next'

import logoBlack from '../../../assets/branding/wcos-logo-black.svg'
import logoWhite from '../../../assets/branding/wcos-logo-white.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellWindow } from '../core/desktop.types'
import { shellIcon } from '../core/shell.assets'
import { systemInfo } from '../core/system-info'
import { TitleBar } from '../desktop/TitleBar'

export function WinverApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const dark = useDesktopStore(state => state.theme === 'dark')
  const owner = useSystemStore(state => state.userAccount?.displayName)
  const device = useSystemStore(state => state.deviceName)
  const close = () => useDesktopStore.getState().close(win.id)

  return <>
    <TitleBar window={win}><img src={shellIcon('winver')} alt="" /><span>{t('apps.winver')}</span></TitleBar>
    <div className="x10-winver" onKeyDown={event => { if (event.key === 'Escape') close() }}>
      <img src={dark ? logoWhite : logoBlack} alt={systemInfo.product} draggable={false} />
      <section>
        <p><strong>{systemInfo.product}</strong><br />
          {t('winver.version', systemInfo)}<br />
          {t('winver.core', systemInfo)}<br />
          {t('winver.cshell', systemInfo)}<br />
          {t('winver.mshell', systemInfo)}</p>
        <p>{t('winver.about')}</p>
        <p>{t('winver.trademark')}</p>
        <p>{t('winver.owner')}<span>{owner}</span><span>{device}</span></p>
      </section>
      <footer><button type="button" autoFocus data-primary onClick={close}>{t('run.ok')}</button></footer>
    </div>
  </>
}
