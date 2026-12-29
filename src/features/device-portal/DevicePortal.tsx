import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Apps20Regular, ArrowClockwise20Regular, ArrowDownload20Regular, BoxMultiple20Regular, DataTrending20Regular, Desktop20Regular, DocumentBulletList20Regular,
  Folder20Regular, Home20Regular, Navigation20Regular, PlugConnected20Regular, Power20Regular, Settings20Regular, ShieldKeyhole20Regular, SignOut20Regular,
  WeatherMoon20Regular, WeatherSunny20Regular, Wifi120Regular, WindowConsole20Regular,
} from '@fluentui/react-icons'

import type { DeviceOrder, DeviceSnapshot, OrderResult } from '../kiosk/core/device'
import {
  AppsPage, ConsolePage, DevicesPage, FilesPage, LogsPage, NetworkPage, OverviewPage, PerformancePage, ProcessesPage,
  ScreenPage, SettingsPage, TpmPage, UpdatePage,
} from './PortalPages'
import type { PortalLink } from './portal.protocol'
import './portal.css'

const pages = {
  overview: [Home20Regular, OverviewPage], screen: [Desktop20Regular, ScreenPage],
  apps: [Apps20Regular, AppsPage], files: [Folder20Regular, FilesPage], processes: [BoxMultiple20Regular, ProcessesPage],
  performance: [DataTrending20Regular, PerformancePage], console: [WindowConsole20Regular, ConsolePage], logs: [DocumentBulletList20Regular, LogsPage],
  network: [Wifi120Regular, NetworkPage], devices: [PlugConnected20Regular, DevicesPage],
  update: [ArrowDownload20Regular, UpdatePage], tpm: [ShieldKeyhole20Regular, TpmPage], settings: [Settings20Regular, SettingsPage],
} as const
type PageId = keyof typeof pages
const groups: readonly (readonly [string, readonly PageId[]])[] = [
  ['device', ['overview', 'screen']], ['manage', ['apps', 'files', 'processes', 'performance', 'console', 'logs']],
  ['connect', ['network', 'devices']], ['protect', ['update', 'tpm', 'settings']],
]

type Greeting = { readonly name: string; readonly model: string; readonly open: boolean }

function PowerOptions({ choose }: { choose: (action: 'restart' | 'shutdown') => void }) {
  const { t } = useTranslation('kiosk')
  return (['restart', 'shutdown'] as const).map(action => <button key={action} type="button" data-warning onClick={() => choose(action)}>
    {t(action === 'restart' ? 'power.restart' : 'power.off')}</button>)
}

/* Renewed Windows Device Portal, with the manners of the Azure portal. It only
   manages the virtual device of the simulator. */
export function DevicePortal({ link, embedded = false }: { link: PortalLink; embedded?: boolean }) {
  const { t, i18n } = useTranslation('kiosk')
  const [greeting, setGreeting] = useState<Greeting | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [device, setDevice] = useState<DeviceSnapshot | null>(null)
  const [lost, setLost] = useState(false)
  const [password, setPassword] = useState('')
  const [user, setUser] = useState('administrator')
  const [wrong, setWrong] = useState(false)
  const [page, setPage] = useState<PageId>('overview')
  const [menu, setMenu] = useState(false)
  const [power, setPower] = useState(false)
  const [dark, setDark] = useState(false)
  const [toast, setToast] = useState<{ text: string; bad: boolean } | null>(null)
  const alive = useRef(true)

  const look = useCallback(async () => {
    if (!token) {
      const hello = await link({ ask: 'hello' })
      if (!alive.current) return
      setGreeting(hello?.reply === 'hello' ? hello : null)
      if (!embedded && hello?.reply === 'hello' && i18n.language !== hello.language) void i18n.changeLanguage(hello.language)
      return
    }
    const state = await link({ ask: 'state', token })
    if (!alive.current) return
    if (state?.reply === 'state') { setDevice(state.device); setLost(false) }
    else if (state?.reply === 'refused') { setToken(null); setDevice(null); setLost(false) }
    else setLost(true)
  }, [embedded, i18n, link, token])

  useEffect(() => {
    alive.current = true
    let timer = 0
    const step = () => { void look().finally(() => { if (alive.current) timer = window.setTimeout(step, 1000) }) }
    timer = window.setTimeout(step, 0)
    return () => { alive.current = false; window.clearTimeout(timer) }
  }, [look])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => { if (!embedded) document.title = `${device?.name ?? greeting?.name ?? 'Kiosk'} - Reborn Device Portal` }, [device?.name, embedded, greeting?.name])

  async function signIn(event: FormEvent) {
    event.preventDefault()
    const reply = await link({ ask: 'sign-in', user, password })
    setPassword('')
    if (reply?.reply === 'signed-in') { setToken(reply.token); setWrong(false) } else setWrong(true)
  }
  const order = useCallback(async (value: DeviceOrder, done?: string): Promise<OrderResult | null> => {
    if (!token) return null
    const reply = await link({ ask: 'order', token, order: value })
    const result = reply?.reply === 'done' ? reply.result : null
    if (!result) setToast({ text: t('portal.lost'), bad: true })
    else if (result.error) setToast({ text: t(`portal.errors.${result.error}`), bad: true })
    else if (done) setToast({ text: done, bad: false })
    void look()
    return result
  }, [link, look, t, token])

  function turn(action: 'restart' | 'shutdown') {
    setPower(false)
    void order({ do: 'power', action })
  }

  const Page = pages[page][1]
  const brand = <strong><i aria-hidden="true"><b /><b /><b /><b /></i>Reborn Device Portal</strong>

  if (!device || !token) return <div className="device-portal" data-theme={dark ? 'dark' : 'light'} data-embedded={embedded}>
    <header className="dp-top">{brand}</header>
    <div className="dp-door">{!greeting ? <section><h1>{t('portal.searching')}</h1><p>{t('portal.searchingBody')}</p><progress aria-label={t('portal.searching')} /></section>
      : !greeting.open ? <section><h1>{t('portal.closed')}</h1><p>{t('portal.closedBody')}</p></section>
      : <form autoComplete="off" onSubmit={event => { void signIn(event) }}>
        <h1>{t('portal.signIn')}</h1><p>{greeting.name} · {greeting.model}</p>
        <label>{t('portal.user')}<input value={user} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={event => setUser(event.target.value)} /></label>
        <label>{t('portal.password')}<input type="password" value={password} autoComplete="off" autoFocus onChange={event => setPassword(event.target.value)} /></label>
        {wrong && <p role="alert">{t('portal.wrong')}</p>}
        <button type="submit" data-primary disabled={!password}>{t('portal.enter')}</button>
        <small>{t('portal.simulated')}</small></form>}</div>
  </div>

  return <div className="device-portal" data-theme={dark ? 'dark' : 'light'} data-embedded={embedded} data-menu={menu}>
    <header className="dp-top">
      <button type="button" className="dp-menu" aria-label={t('rail.toggle')} aria-expanded={menu} onClick={() => setMenu(!menu)}><Navigation20Regular /></button>{brand}<i />
      <button type="button" aria-label={t(dark ? 'portal.lightTheme' : 'portal.darkTheme')} title={t(dark ? 'portal.lightTheme' : 'portal.darkTheme')} onClick={() => setDark(!dark)}>{dark ? <WeatherSunny20Regular /> : <WeatherMoon20Regular />}</button>
      <span>administrator<small>{device.name}</small></span>
      <button type="button" aria-label={t('portal.signOut')} title={t('portal.signOut')} onClick={() => { setToken(null); setDevice(null) }}><SignOut20Regular /></button>
    </header>
    <nav className="dp-nav" aria-label={t('portal.sections')}>{groups.map(([group, ids]) => <div key={group}><h2>{t(`portal.groups.${group}`)}</h2>{ids.map(id => {
      const Icon = pages[id][0]
      return <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => { setPage(id); setMenu(false) }}><Icon />{t(`portal.pages.${id}`)}</button>
    })}</div>)}</nav>
    <main className="dp-main" inert={lost}>
      <p className="dp-path">{t('portal.devices')} › {device.name} › {t(`portal.pages.${page}`)}</p>
      <h1>{device.name} <span>| {t(`portal.pages.${page}`)}</span></h1>
      <div className="dp-bar"><button type="button" onClick={() => { void look() }}><ArrowClockwise20Regular />{t('portal.refresh')}</button>
        <button type="button" aria-expanded={power} onClick={() => setPower(!power)}><Power20Regular />{t('portal.power')}</button>
        {power && <PowerOptions choose={turn} />}</div>
      <div className="dp-page" key={page}><Page device={device} order={order} /></div>
      <footer>{t('portal.simulated')}</footer>
    </main>
    {lost && <div className="dp-lost" role="alert"><section><h1>{t('portal.lost')}</h1><p>{t('portal.lostBody')}</p><progress aria-label={t('portal.lost')} /></section></div>}
    {toast && <p className="dp-toast" role="status" data-bad={toast.bad}>{toast.text}</p>}
  </div>
}
