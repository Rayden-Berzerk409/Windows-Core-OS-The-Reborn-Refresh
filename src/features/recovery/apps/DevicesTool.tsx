import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowDownload20Regular, ChevronDown12Regular, ChevronRight12Regular, TabDesktopSearch20Regular, Info20Regular, PlugDisconnected20Regular, PlugConnected20Regular,
  QuestionCircle20Regular, TextBulletListTree20Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { fingerprintDriver, sites } from '../core/catalog'
import { deviceGroups, media } from '../core/devices'
import { windowsIcon } from '../core/recovery.assets'
import { useJob } from '../core/recovery.hooks'
import { useRecoveryStore } from '../core/recovery.store'
import { Menu, MenuBar, type MenuItems } from '../env/MenuBar'

const ROOT = 'root'
const tabs = ['general', 'driver', 'details'] as const
const codeOf = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 65_536, 7).toString(16).toUpperCase().padStart(4, '0')

export function DevicesTool() {
  const { t, i18n } = useTranslation('recovery')
  const storage = useSystemStore(state => state.setupStorage)
  const computer = useSystemStore(state => state.deviceName) ?? 'CORE-RECOVERY'
  const { installed, files, disabled } = useRecoveryStore()
  const { open, close } = useRecoveryStore.getState()
  const [shown, setShown] = useState<readonly string[]>([ROOT, 'other'])
  const [hidden, setHidden] = useState(false)
  const [chosen, setChosen] = useState(ROOT)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [details, setDetails] = useState<typeof tabs[number] | null>(null)
  const [message, setMessage] = useState('')
  const { job, run } = useJob()
  const tree = useRef<HTMLDivElement>(null)

  const groups = useMemo(() => {
    const disks = storage.status === 'ready' ? storage.topology.disks.map(disk => media[disk.medium]) : []
    return deviceGroups(disks, installed).filter(group => hidden || !group.hidden)
      .map(group => ({ ...group, label: t(`devices.groups.${group.id}`) }))
      .sort((a, b) => a.label.localeCompare(b.label, i18n.resolvedLanguage))
  }, [hidden, i18n.resolvedLanguage, installed, storage, t])
  const [groupId, index] = chosen.split(':')
  const group = groups.find(item => item.id === groupId)
  const device = index === undefined ? undefined : group?.devices[Number(index)]
  const missing = groupId === 'other'
  const off = disabled.includes(chosen)
  const isOpen = (id: string) => shown.includes(id)
  const toggle = (id: string) => setShown(isOpen(id) ? shown.filter(item => item !== id) : [...shown, id])
  const rows = [ROOT, ...isOpen(ROOT) ? groups.flatMap(item => [item.id, ...isOpen(item.id) ? item.devices.map((_, at) => `${item.id}:${at}`) : []]) : []]
  const all = groups.map(item => item.id)

  useEffect(() => { tree.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [chosen])

  function update() {
    setDetails(null)
    if (missing) { if (files.some(file => file.name === fingerprintDriver)) open('updates'); else open('edge', sites.catalog); return }
    setMessage(t('devices.searching'))
    run([2], () => setMessage(t('devices.best')))
  }
  function scan() {
    setMessage(t('devices.scanning'))
    run([2], () => setMessage(t('devices.scanned')))
  }
  function power() {
    useRecoveryStore.setState({ disabled: off ? disabled.filter(item => item !== chosen) : [...disabled, chosen] })
    setMessage(t(off ? 'devices.enabled' : 'devices.disabled', { name: device }))
  }
  const canPower = !!device && !group?.fixed && !missing
  const actions: MenuItems = [
    { id: 'update', label: t('devices.actions.update'), act: update, disabled: !device || !!job },
    { id: 'power', label: t(off ? 'devices.actions.enable' : 'devices.actions.disable'), act: power, disabled: !canPower || !!job }, null,
    { id: 'scan', label: t('devices.actions.scan'), act: scan, disabled: !!job }, null,
    { id: 'details', label: t('devices.actions.properties'), act: () => setDetails('general'), disabled: !device },
  ]
  const collapse = () => { setShown([ROOT]); setChosen(ROOT) }

  function key(event: React.KeyboardEvent) {
    const at = rows.indexOf(chosen)
    const go = (next: string | undefined) => { event.preventDefault(); if (next) setChosen(next) }
    if (event.key === 'ArrowDown') go(rows[at + 1])
    else if (event.key === 'ArrowUp') go(rows[at - 1])
    else if (event.key === 'Home') go(rows[0])
    else if (event.key === 'End') go(rows.at(-1))
    else if (event.key === 'ArrowRight') { if (device) return; if (isOpen(chosen)) go(rows[at + 1]); else { event.preventDefault(); toggle(chosen) } }
    else if (event.key === 'ArrowLeft') { if (!device && isOpen(chosen)) { event.preventDefault(); toggle(chosen) } else go(device ? groupId : ROOT) }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (device) setDetails('general'); else toggle(chosen) }
  }

  const row = (id: string, level: number, icon: string, label: string, state?: 'warning' | 'disabled') => {
    const branch = level < 3
    return <div key={id} id={`rc-node-${id}`} role="treeitem" aria-level={level} aria-selected={chosen === id} aria-expanded={branch ? isOpen(id) : undefined} style={{ paddingLeft: level * 22 - 16 }}
      onClick={() => setChosen(id)} onDoubleClick={() => branch ? toggle(id) : setDetails('general')}
      onContextMenu={event => {
        event.preventDefault()
        const box = tree.current!.parentElement!.getBoundingClientRect()
        setChosen(id); setMenu({ x: Math.max(4, Math.min(event.clientX - box.left, box.width - 270)), y: Math.max(4, Math.min(event.clientY - box.top, box.height - 210)) })
      }}>
      <span className="rc-twist" onClick={event => { if (branch) { event.stopPropagation(); toggle(id) } }}>{branch && (isOpen(id) ? <ChevronDown12Regular /> : <ChevronRight12Regular />)}</span>
      <span className="rc-node-icon"><img src={windowsIcon(`class-${icon}`)} alt="" />{state && <img src={windowsIcon(`overlay-${state}`)} alt={t(state === 'warning' ? 'devices.missing' : 'devices.off')} />}</span>{label}</div>
  }

  return <div className="rc-mmc">
    <MenuBar label={t('tools.devices.title')} menus={[
      { id: 'file', label: t('mmc.file'), items: [{ id: 'exit', label: t('mmc.exit'), act: () => close('devices') }] },
      { id: 'action', label: t('mmc.action'), items: actions },
      { id: 'view', label: t('mmc.view'), items: [
        { id: 'expand', label: t('devices.actions.expand'), act: () => setShown([ROOT, ...all]) }, { id: 'collapse', label: t('devices.actions.collapse'), act: collapse }, null,
        { id: 'hidden', label: t('devices.actions.hidden'), checked: hidden, act: () => { setHidden(!hidden); if (groupId === 'volumes') setChosen(ROOT) } }] },
      { id: 'help', label: t('mmc.help'), items: [{ id: 'support', label: t('mmc.support'), act: () => open('edge', sites.support) }] },
    ]} buttons={[
      { id: 'tree', label: t('devices.actions.expand'), icon: <TextBulletListTree20Regular />, act: () => { if (all.every(isOpen)) collapse(); else setShown([ROOT, ...all]) } }, null,
      { id: 'details', label: t('devices.actions.properties'), icon: <Info20Regular />, act: () => setDetails('general'), disabled: !device },
      { id: 'help', label: t('mmc.support'), icon: <QuestionCircle20Regular />, act: () => open('edge', sites.support) }, null,
      { id: 'update', label: t('devices.actions.update'), icon: <ArrowDownload20Regular />, act: update, disabled: !device || !!job },
      { id: 'power', label: t(off ? 'devices.actions.enable' : 'devices.actions.disable'), icon: off ? <PlugConnected20Regular /> : <PlugDisconnected20Regular />, act: power, disabled: !canPower || !!job }, null,
      { id: 'scan', label: t('devices.actions.scan'), icon: <TabDesktopSearch20Regular />, act: scan, disabled: !!job },
    ]} />
    <div ref={tree} className="rc-tree" role="tree" tabIndex={0} aria-label={t('tools.devices.title')} aria-activedescendant={`rc-node-${chosen}`} onKeyDown={key}>
      {row(ROOT, 1, 'computer', computer)}
      {isOpen(ROOT) && groups.map(item => <div key={item.id} role="group">{row(item.id, 2, item.icon, item.label)}
        {isOpen(item.id) && item.devices.map((name, at) => { const id = `${item.id}:${at}`; return row(id, 3, item.icon, name, item.id === 'other' ? 'warning' : disabled.includes(id) ? 'disabled' : undefined) })}</div>)}
    </div>
    <footer className="rc-mmc-status" role="status">{message}{job && <progress />}</footer>
    {menu && <Menu items={actions} label={t('mmc.action')} style={{ left: menu.x, top: menu.y }} onClose={() => setMenu(null)} />}
    {details && device && group && <div className="rc-modal" data-inside onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setDetails(null) } }}>
      <section className="rc-dialog rc-properties" role="dialog" aria-modal="true" aria-label={t('devices.properties', { name: device })}>
        <h2><img src={windowsIcon(`class-${group.icon}`)} alt="" />{device}</h2>
        <div role="tablist">{tabs.map(tab => <button key={tab} type="button" role="tab" aria-selected={details === tab} onClick={() => setDetails(tab)}>{t(`devices.tabs.${tab}`)}</button>)}</div>
        <div role="tabpanel">{details === 'general' ? <>
          <dl className="rc-facts"><dt>{t('devices.type')}</dt><dd>{group.label}</dd><dt>{t('devices.maker')}</dt><dd>{device.includes('Reborn') ? 'Reborn Devices' : 'Microsoft'}</dd></dl>
          <h3>{t('devices.state')}</h3><p data-bad={missing || off}>{t(missing ? 'devices.missing' : off ? 'devices.off' : 'devices.good')}</p></>
          : details === 'driver' ? <><dl className="rc-facts"><dt>{t('devices.provider')}</dt><dd>{missing ? '—' : device.includes('Reborn') ? 'Reborn Devices' : 'Microsoft'}</dd>
            <dt>{t('devices.version')}</dt><dd>{missing ? '—' : groupId === 'biometric' ? '1.8.40' : '10.0.26337.1'}</dd><dt>{t('devices.signer')}</dt><dd>{missing ? '—' : 'Microsoft Windows'}</dd></dl>
          <div className="rc-properties-actions"><button type="button" onClick={update}>{t(missing ? files.some(file => file.name === fingerprintDriver) ? 'devices.install' : 'devices.search' : 'devices.actions.update')}</button>
            <button type="button" disabled={!canPower} onClick={power}>{t(off ? 'devices.actions.enable' : 'devices.actions.disable')}</button></div></>
          : <dl className="rc-facts"><dt>{t('devices.hardware')}</dt><dd>PCI\VEN_1D0D&DEV_{codeOf(chosen)}</dd><dt>{t('devices.className')}</dt><dd>{group.id}</dd></dl>}</div>
        <footer><button type="button" data-primary autoFocus onClick={() => setDetails(null)}>{t('close')}</button></footer>
      </section></div>}
  </div>
}
