import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDownload20Regular, Delete20Regular, Play20Regular, Send20Regular, Stop20Regular } from '@fluentui/react-icons'

import { mshellNames } from '../../core/mshell/mshell.policy'
import type { ShellId } from '../../core/types/system.types'
import { usbDevices, type DeviceOrder, type DeviceSnapshot, type OrderResult } from '../kiosk/core/device'
import { kioskIcon } from '../kiosk/core/kiosk.assets'
import { kioskAppIds, startupAppIds, type StartupAppId } from '../kiosk/core/kiosk.types'
import { PortalChart } from './PortalChart'

export interface PageProps {
  readonly device: DeviceSnapshot
  readonly order: (order: DeviceOrder, done?: string) => Promise<OrderResult | null>
}

function useTexts(language: string) {
  const { t } = useTranslation('kiosk')
  const hour = (at: number) => new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(at)
  const moment = (at: number) => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(at)
  const bytes = (value: number) => value < 1024 ? `${value} B` : `${(value / 1024).toFixed(1)} KB`
  return { t, hour, moment, bytes }
}

const uptime = (from: number) => {
  const minutes = Math.max(0, Math.floor((Date.now() - from) / 60_000))
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
const Toggle = ({ label, on, change, disabled }: { label: string; on: boolean; change: (on: boolean) => void; disabled?: boolean }) =>
  <label className="dp-toggle"><input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={event => change(event.target.checked)} /><span>{label}</span></label>
const Blade = ({ title, children }: { title: string; children: ReactNode }) => <section className="dp-blade"><h2>{title}</h2>{children}</section>

function Charts({ device }: { device: DeviceSnapshot }) {
  const { t, hour } = useTexts(device.language)
  const pick = (key: 'cpu' | 'memory' | 'received' | 'sent') => device.samples.map(sample => ({ at: sample.at, value: sample[key] }))
  const highest = (key: 'received' | 'sent') => {
    const top = Math.max(20, ...device.samples.map(sample => sample[key]))
    return Math.ceil(top / 20) * 20
  }
  return <div className="dp-charts">
    <PortalChart title={t('home.cpu')} points={pick('cpu')} highest={100} unit="%" format={hour} />
    <PortalChart title={t('home.memory')} points={pick('memory')} highest={100} unit="%" format={hour} />
    <PortalChart title={t('portal.received')} points={pick('received')} highest={highest('received')} unit="KB/s" format={hour} />
    <PortalChart title={t('portal.sent')} points={pick('sent')} highest={highest('sent')} unit="KB/s" format={hour} />
  </div>
}

export function OverviewPage({ device }: PageProps) {
  const { t } = useTexts(device.language)
  const facts: readonly (readonly [string, ReactNode])[] = [
    [t('portal.status'), <span key="s" className="dp-state" data-on={device.phase === 'desktop'}>{t(device.phase === 'desktop' ? 'portal.inUse' : 'portal.locked')}</span>],
    [t('device.model'), device.model], [t('device.version'), device.build], [t('device.uptime'), uptime(device.bootedAt)],
    [t('device.ip'), device.ip ?? t('device.offline')], ['MAC', device.mac], [t('device.network'), device.network ?? '—'],
    [t('settings.startup'), t(`apps.${device.startup}`)],
  ]
  return <>
    <dl className="dp-essentials">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    <Charts device={device} />
  </>
}

export function ScreenPage({ device, order }: PageProps) {
  const { t } = useTexts(device.language)
  const [text, setText] = useState('')
  const busy = device.phase === 'desktop'
  return <>
    <div className="dp-screen"><div><img src={kioskIcon(device.app)} alt="" /><strong>{busy ? t(`apps.${device.app}`) : t('portal.locked')}</strong><span>{device.name}</span></div><i /></div>
    <Blade title={t('portal.openApp')}>{!busy && <p>{t('portal.errors.locked')}</p>}
      <div className="dp-row">{kioskAppIds.map(id => <button key={id} type="button" disabled={!busy} aria-pressed={busy && device.app === id} onClick={() => { void order({ do: 'open', app: id }) }}><img src={kioskIcon(id)} alt="" />{t(`apps.${id}`)}</button>)}</div></Blade>
    <Blade title={t('portal.message')}><p>{t('portal.messageBody')}</p>
      <form className="dp-row" onSubmit={event => { event.preventDefault(); void order({ do: 'message', text }, t('portal.sentMessage')); setText('') }}>
        <input value={text} maxLength={180} placeholder={t('portal.messageHint')} aria-label={t('portal.message')} onChange={event => setText(event.target.value)} />
        <button type="submit" data-primary disabled={!text.trim()}><Send20Regular />{t('portal.send')}</button></form></Blade>
    <Blade title={t('settings.volume')}><input type="range" min={0} max={100} value={device.volume} aria-label={t('settings.volume')} onChange={event => { void order({ do: 'volume', value: Number(event.target.value) }) }} /></Blade>
    <Blade title={t('portal.remote')}><p>{t('portal.remoteBody')}</p><Toggle label={t('portal.remoteOn')} on={device.remote} change={on => { void order({ do: 'remote', on }) }} /></Blade>
  </>
}

export function AppsPage({ device, order }: PageProps) {
  const { t } = useTexts(device.language)
  return <>
    <div className="dp-table"><table><thead><tr><th>{t('portal.app')}</th><th>{t('portal.status')}</th><th>{t('settings.startup')}</th><th /></tr></thead>
      <tbody>{kioskAppIds.map(id => { const on = device.running.includes(id); return <tr key={id}>
        <td><img src={kioskIcon(id)} alt="" />{t(`apps.${id}`)}</td><td><span className="dp-state" data-on={on}>{t(on ? 'appsPage.running' : 'portal.stopped')}</span></td>
        <td>{startupAppIds.includes(id as StartupAppId) && <input type="radio" name="dp-startup" checked={device.startup === id} aria-label={`${t('settings.startup')}: ${t(`apps.${id}`)}`} onChange={() => { void order({ do: 'startup', app: id as StartupAppId, assigned: device.assigned }, t('portal.saved')) }} />}</td>
        <td>{on ? <button type="button" disabled={id === 'device'} onClick={() => { void order({ do: 'close', app: id }) }}><Stop20Regular />{t('portal.stop')}</button>
          : <button type="button" onClick={() => { void order({ do: 'open', app: id }) }}><Play20Regular />{t('portal.start')}</button>}</td></tr> })}</tbody></table></div>
    <Blade title={t('settings.assigned')}><p>{t('settings.assignedBody')}</p><Toggle label={t('settings.assigned')} on={device.assigned} disabled={device.startup === 'device'} change={on => { void order({ do: 'startup', app: device.startup, assigned: on }, t('portal.saved')) }} /></Blade>
    <Blade title="Blinky"><p>{t('portal.blinky')}</p><div className="dp-row"><Toggle label={t('portal.light')} on={device.led.on} change={on => { void order({ do: 'led', on, interval: device.led.interval }) }} />
      <label>{t('portal.interval', { value: device.led.interval })}<input type="range" min={100} max={2000} step={50} value={Math.max(100, Math.min(2000, device.led.interval))} onChange={event => { void order({ do: 'led', on: true, interval: Number(event.target.value) }) }} /></label></div></Blade>
  </>
}

export function FilesPage({ device, order }: PageProps) {
  const { t, moment, bytes } = useTexts(device.language)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  function download(file: { name: string; text: string }) {
    const url = URL.createObjectURL(new Blob([file.text], { type: 'text/plain' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <>
    <p>C:\Data\Users\DefaultAccount\Documents</p>
    <div className="dp-table"><table><thead><tr><th>{t('portal.file')}</th><th>{t('portal.date')}</th><th>{t('portal.size')}</th><th /></tr></thead>
      <tbody>{device.files.map(file => <tr key={file.name}><td><button type="button" className="dp-link" onClick={() => { setName(file.name); setText(file.text) }}>{file.name}</button></td><td>{moment(file.at)}</td><td>{bytes(file.text.length)}</td>
        <td><button type="button" title={t('portal.download')} aria-label={`${t('portal.download')}: ${file.name}`} onClick={() => download(file)}><ArrowDownload20Regular /></button><button type="button" title={t('portal.delete')} aria-label={`${t('portal.delete')}: ${file.name}`} onClick={() => { void order({ do: 'delete-file', name: file.name }) }}><Delete20Regular /></button></td></tr>)}</tbody></table>
      {!device.files.length && <p>{t('portal.empty')}</p>}</div>
    <Blade title={t('portal.newFile')}><form className="dp-stack" onSubmit={event => { event.preventDefault(); void order({ do: 'save-file', name, text }, t('portal.saved')) }}>
      <input value={name} maxLength={60} placeholder="notes.txt" aria-label={t('portal.file')} spellCheck={false} onChange={event => setName(event.target.value)} />
      <textarea rows={5} value={text} maxLength={16_000} aria-label={t('portal.content')} onChange={event => setText(event.target.value)} />
      <button type="submit" data-primary disabled={!name.trim()}>{t('portal.save')}</button></form></Blade>
  </>
}

export function ProcessesPage({ device, order }: PageProps) {
  const { t } = useTexts(device.language)
  return <div className="dp-table"><table><thead><tr><th>PID</th><th>{t('portal.name')}</th><th>{t('portal.user')}</th><th>CPU</th><th>{t('home.memory')}</th><th /></tr></thead>
    <tbody>{device.processes.map(item => <tr key={item.pid}><td>{item.pid}</td><td>{item.name}</td><td>{item.user}</td><td>{item.cpu.toFixed(1)} %</td><td>{item.megabytes} MB</td>
      <td>{item.app && item.app !== 'device' && <button type="button" onClick={() => { void order({ do: 'kill', pid: item.pid }) }}><Stop20Regular />{t('portal.end')}</button>}</td></tr>)}</tbody></table></div>
}

export function PerformancePage({ device }: PageProps) {
  const { t, hour } = useTexts(device.language)
  return <><Charts device={device} /><Blade title={t('portal.lastMeasures')}><div className="dp-table"><table><thead><tr><th>{t('portal.hour')}</th><th>CPU</th><th>{t('home.memory')}</th><th>{t('portal.received')}</th><th>{t('portal.sent')}</th></tr></thead>
    <tbody>{device.samples.slice(-8).reverse().map(item => <tr key={item.at}><td>{hour(item.at)}</td><td>{item.cpu.toFixed(1)} %</td><td>{item.memory.toFixed(1)} %</td><td>{item.received.toFixed(0)} KB/s</td><td>{item.sent.toFixed(0)} KB/s</td></tr>)}</tbody></table></div></Blade></>
}

export function ConsolePage({ order }: PageProps) {
  const { t } = useTranslation('kiosk')
  const [line, setLine] = useState('')
  const [lines, setLines] = useState<readonly string[]>([])
  const box = useRef<HTMLPreElement>(null)
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight) }, [lines])
  async function run() {
    const text = line
    setLine('')
    if (text.trim().toLowerCase() === 'cls') return setLines([])
    const result = await order({ do: 'run', line: text })
    setLines(current => [...current, `> ${text}`, ...(result?.output ?? [t('portal.lost')]), ''].slice(-300))
  }
  return <><p>{t('portal.consoleBody')}</p><pre ref={box} className="dp-console" aria-live="polite">{lines.join('\n')}</pre>
    <form className="dp-row" onSubmit={event => { event.preventDefault(); void run() }}><input value={line} autoFocus placeholder="systeminfo" aria-label={t('pages.console')} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={event => setLine(event.target.value)} />
      <button type="submit" data-primary>{t('portal.run')}</button></form></>
}

export function LogsPage({ device }: PageProps) {
  const { t, hour } = useTexts(device.language)
  const [level, setLevel] = useState('all')
  const logs = device.logs.filter(item => level === 'all' || item.level === level)
  return <><label className="dp-field">{t('portal.level')}<select value={level} onChange={event => setLevel(event.target.value)}>{['all', 'info', 'warning', 'error'].map(id => <option key={id} value={id}>{t(`portal.levels.${id}`)}</option>)}</select></label>
    <div className="dp-table"><table><thead><tr><th>{t('portal.hour')}</th><th>{t('portal.level')}</th><th>{t('portal.source')}</th><th>{t('portal.event')}</th></tr></thead>
      <tbody>{logs.map(item => <tr key={item.id}><td>{hour(item.at)}</td><td><span className="dp-level" data-level={item.level}>{t(`portal.levels.${item.level}`)}</span></td><td>{item.source}</td><td>{item.text}</td></tr>)}</tbody></table>{!logs.length && <p>{t('portal.empty')}</p>}</div></>
}

export function NetworkPage({ device, order }: PageProps) {
  const { t } = useTexts(device.language)
  return <><p>{t('portal.networkBody')}</p><div className="dp-table"><table><thead><tr><th>{t('device.network')}</th><th>{t('portal.signal')}</th><th>{t('portal.status')}</th><th /></tr></thead>
    <tbody>{device.networks.map(item => { const on = item.name === device.network; return <tr key={item.id}><td>{item.name}</td><td>{'●'.repeat(item.signal)}{'○'.repeat(4 - item.signal)}</td><td>{on ? t('portal.connected') : t(item.secured ? 'portal.secured' : 'portal.unsecured')}</td>
      <td>{!on && <button type="button" onClick={() => { void order({ do: 'network', id: item.id }) }}>{t('portal.connect')}</button>}</td></tr> })}</tbody></table></div>
    <dl className="dp-essentials">{[['IPv4', device.ip ?? '—'], ['IPv6', device.ip ? device.ipv6 : '—'], ['MAC', device.mac]].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></>
}

export function DevicesPage({ device }: PageProps) {
  const { t } = useTexts(device.language)
  return <div className="dp-table"><table><thead><tr><th>{t('portal.name')}</th><th>{t('portal.status')}</th></tr></thead><tbody>{usbDevices.map(item => <tr key={item}><td>{item}</td><td>{t('portal.working')}</td></tr>)}</tbody></table></div>
}

export function UpdatePage({ device, order }: PageProps) {
  const { t, moment } = useTexts(device.language)
  const { stage, progress, items, history, checkedAt } = device.update
  const name = (id: string) => id.startsWith('shell-') ? t('update.items.shell', { shell: mshellNames[id.slice(6) as ShellId] }) : t(`update.items.${id}`)
  return <>
    <Blade title={t(`update.${stage}`)}><p>{checkedAt ? t('update.last', { value: moment(checkedAt) }) : t('update.never')}</p>
      {(stage === 'downloading' || stage === 'installing' || stage === 'searching') && <progress value={progress} aria-label={t(`update.${stage}`)} />}
      {items.length > 0 && <ul>{items.map(item => <li key={item.id}>{name(item.id)} <small>{item.megabytes} MB</small></li>)}</ul>}
      <div className="dp-row">{stage === 'idle' && <button type="button" data-primary disabled={!device.ip} onClick={() => { void order({ do: 'update', action: 'check' }) }}>{t('update.check')}</button>}
        {stage === 'available' && <button type="button" data-primary onClick={() => { void order({ do: 'update', action: 'install' }) }}>{t('update.install')}</button>}
        {stage === 'restart' && <button type="button" data-primary onClick={() => { void order({ do: 'power', action: 'restart' }) }}>{t('update.now')}</button>}</div></Blade>
    <Blade title={t('update.batch')}><p>{t('update.batchBody')}</p><Toggle label={t('update.batch')} on={device.batch} change={on => { void order({ do: 'batch', on }) }} /></Blade>
    <Blade title={t('update.history')}>{history.length ? <ul>{history.map(item => <li key={`${item.id}${item.at}`}>{name(item.id)} <small>{moment(item.at)}</small></li>)}</ul> : <p>{t('update.noHistory')}</p>}</Blade>
  </>
}

export function TpmPage({ device }: PageProps) {
  const { t } = useTexts(device.language)
  return <><p>{t('portal.tpmBody')}</p><dl className="dp-essentials">{[[t('portal.status'), t('portal.tpmReady')], [t('portal.version'), '2.0'], [t('portal.maker'), 'Reborn (simulated)'], [t('portal.slots'), '10']].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></>
}

export function SettingsPage({ device, order }: PageProps) {
  const { t } = useTexts(device.language)
  const [name, setName] = useState(device.name)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  return <>
    <Blade title={t('device.name')}><form className="dp-row" onSubmit={event => { event.preventDefault(); void order({ do: 'rename', name }, t('portal.saved')) }}><input value={name} maxLength={15} aria-label={t('device.name')} spellCheck={false} onChange={event => setName(event.target.value)} />
      <button type="submit" data-primary disabled={!name || name === device.name}>{t('portal.save')}</button></form></Blade>
    <Blade title={t('settings.portalPassword')}><p>{t('portal.passwordBody')}</p><form className="dp-stack" autoComplete="off" onSubmit={event => { event.preventDefault(); void order({ do: 'password', current, next }) }}>
      <label>{t('settings.current')}<input type="password" value={current} autoComplete="off" onChange={event => setCurrent(event.target.value)} /></label><label>{t('settings.next')}<input type="password" value={next} autoComplete="off" onChange={event => setNext(event.target.value)} /></label>
      <button type="submit" data-primary disabled={!current || next.length < 4}>{t('settings.change')}</button></form></Blade>
    <Blade title={t('settings.diagnostics')}><p>{t(`settings.level.${device.diagnostics}Body`)}</p><select value={device.diagnostics} aria-label={t('settings.diagnostics')} onChange={event => { void order({ do: 'diagnostics', level: event.target.value === 'full' ? 'full' : 'basic' }) }}>
      <option value="basic">{t('settings.level.basic')}</option><option value="full">{t('settings.level.full')}</option></select>
      <Toggle label={t('settings.location')} on={device.location} change={on => { void order({ do: 'location', on }) }} /></Blade>
  </>
}
