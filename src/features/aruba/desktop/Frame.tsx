import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Dismiss20Regular, LayoutColumnTwo20Regular, Maximize20Regular, Subtract20Regular } from '@fluentui/react-icons'

import { arubaIcon } from '../core/aruba.assets'
import { useArubaStore } from '../core/aruba.store'
import type { ArubaAppId } from '../core/aruba.types'

/* Header of every app: large targets, one app or two side by side. */
export function Frame({ app, title, tools, children }: {
  app: ArubaAppId
  title?: ReactNode
  tools?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation(['aruba', 'desktop'])
  const shared = useArubaStore(state => state.right !== null)
  const { close, show, split } = useArubaStore.getState()

  return <>
    <header className="aruba-frame">
      <img src={arubaIcon(app)} alt="" />
      <div className="aruba-frame-title">{title ?? <strong>{t(`apps.${app}`)}</strong>}</div>
      {tools}
      <span className="aruba-frame-buttons">
        <button type="button" aria-label={t(shared ? 'window.full' : 'window.split')} title={t(shared ? 'window.full' : 'window.split')}
          onClick={() => shared ? show(app) : split(app)}>{shared ? <Maximize20Regular /> : <LayoutColumnTwo20Regular />}</button>
        <button type="button" aria-label={t('desktop:window.minimize')} title={t('desktop:window.minimize')} onClick={() => show(null)}><Subtract20Regular /></button>
        <button type="button" data-close aria-label={t('desktop:window.close')} title={t('desktop:window.close')} onClick={() => close(app)}><Dismiss20Regular /></button>
      </span>
    </header>
    <div className="aruba-app" data-app={app}>{children}</div>
  </>
}
