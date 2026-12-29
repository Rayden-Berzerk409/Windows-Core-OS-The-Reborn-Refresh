import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy16Regular, Dismiss20Regular, Info20Regular, Open16Regular } from '@fluentui/react-icons'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { deviceIPv6, deviceMac } from '../core/device.address'
import { deviceModel, usbDevices } from '../core/device'
import { useDeviceAddress, useUptime } from '../core/kiosk.hooks'
import { TOTAL_MEMORY, useKioskStore } from '../core/kiosk.store'
import type { PerformanceSample } from '../core/kiosk.types'
import { BoardArt } from './BoardArt'

function Trend({ values, highest }: { values: readonly number[]; highest: number }) {
  if (values.length < 2) return <svg viewBox="0 0 120 34" aria-hidden="true" />
  const line = values.map((value, index) =>
    `${(120 - (values.length - 1 - index) * (120 / 39)).toFixed(1)} ${(32 - Math.min(1, value / highest) * 28).toFixed(1)}`).join('L')
  const first = (120 - (values.length - 1) * (120 / 39)).toFixed(1)
  return <svg viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true">
    <path d={`M${line}L120 34L${first} 34Z`} fill="var(--accent)" opacity=".16" />
    <path d={`M${line}`} fill="none" stroke="var(--line)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
}

/* What the board says about itself, as the default app of Windows 10 IoT Core. */
export function HomePage() {
  const { t } = useTranslation('kiosk')
  const { samples, build, notice, message } = useKioskStore()
  const { open, show, set } = useKioskStore.getState()
  const name = useSystemStore(state => state.deviceName)
  const network = useVirtualNetworkStore(state => state.networks.find(item => item.id === state.connection?.networkId)?.name)
  const { ip, port } = useDeviceAddress()
  const uptime = useUptime()
  const [copied, setCopied] = useState(false)
  const recent = samples.slice(-40)
  const last = samples.at(-1)
  const pick = (key: keyof PerformanceSample) => recent.map(sample => sample[key])
  const traffic = Math.max(120, ...pick('received'))

  async function copy() {
    if (!ip) return
    try { await navigator.clipboard.writeText(ip); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { /* Without permission nothing is copied. */ }
  }

  return <>
    {notice && <div className="ki-notice"><Info20Regular /><p>{t('home.notice')} <button type="button" className="ki-link" onClick={() => show('learn')}>{t('home.learn')}</button></p>
      <button type="button" aria-label={t('home.dismiss')} onClick={() => set({ notice: false })}><Dismiss20Regular /></button></div>}
    <div className="ki-home" data-message={!!message}>
      <BoardArt />
      <section>
        <h1>{deviceModel}</h1>
        <dl className="ki-facts">
          <div><dt>{t('device.name')}</dt><dd>{name}</dd></div>
          <div><dt>{t('device.network')}</dt><dd>{network ?? t('device.offline')}</dd></div>
          <div><dt>{t('device.ip')}</dt><dd>{ip ? <>
            {/* The door that Windows Device Portal always had. */}
            <button type="button" className="ki-address" title={t('home.address')} onClick={() => open('edge', `http://${ip}:${port}`)}>{ip}<Open16Regular /></button>
            <button type="button" className="ki-copy" aria-label={t('home.copy')} title={t('home.copy')} onClick={() => { void copy() }}><Copy16Regular /></button>
            {copied && <small role="status">{t('home.copied')}</small>}</> : '—'}</dd></div>
          <div><dt>{t('device.version')}</dt><dd>{build}</dd></div>
          <div><dt>{t('device.uptime')}</dt><dd>{uptime}</dd></div>
        </dl>
      </section>
    </div>
    <div className="ki-cards">
      <article><h2>{t('home.cpu')}</h2><strong>{Math.round(last?.cpu ?? 0)} %</strong><Trend values={pick('cpu')} highest={100} /><small>{t('home.cores')}</small></article>
      <article><h2>{t('home.memory')}</h2><strong>{Math.round((last?.memory ?? 0) / 100 * TOTAL_MEMORY)} MB</strong><Trend values={pick('memory')} highest={100} />
        <small>{t('home.available', { free: Math.round((1 - (last?.memory ?? 0) / 100) * TOTAL_MEMORY), total: TOTAL_MEMORY })}</small></article>
      <article><h2>{t('home.traffic')}</h2><strong>{Math.round(last?.received ?? 0)} KB/s</strong><Trend values={pick('received')} highest={traffic} /><small>{t('home.sent', { value: Math.round(last?.sent ?? 0) })}</small></article>
      <article><h2>{t('home.addresses')}</h2><dl><div><dt>IPv4</dt><dd>{ip ?? '—'}</dd></div><div><dt>IPv6</dt><dd>{ip ? deviceIPv6 : '—'}</dd></div><div><dt>MAC</dt><dd>{deviceMac}</dd></div></dl></article>
      <article><h2>{t('home.connected')}</h2><ul>{usbDevices.map(item => <li key={item}>{item}</li>)}</ul></article>
    </div>
  </>
}
