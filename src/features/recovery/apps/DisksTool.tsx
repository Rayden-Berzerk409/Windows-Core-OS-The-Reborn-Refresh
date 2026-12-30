import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Add20Regular, ArrowClockwise20Regular, ArrowExpand20Regular, Delete20Regular, Eraser20Regular, Info20Regular, QuestionCircle20Regular,
} from '@fluentui/react-icons'

import { formatRegionalNumber } from '../../../core/regional/regional.formatters'
import { useSystemStore } from '../../../core/state/system.store'
import type { StorageOperation, StorageRegion } from '../../../core/storage'
import { sectorsToMiB } from '../../../core/storage/storage.units'
import { formatStorageCapacity } from '../../setup/data/setup.storage-formatters'
import { sites } from '../core/catalog'
import { windowsIcon } from '../core/recovery.assets'
import { formatSize, useJob } from '../core/recovery.hooks'
import { driveSizes, usedOn, useRecoveryStore } from '../core/recovery.store'
import { lettersOf, visibleRegions } from '../core/volumes'
import { Menu, MenuBar, type MenuItems } from '../env/MenuBar'
import { Confirm } from '../env/parts'

type Action = StorageOperation['type']
const columns = ['volume', 'layout', 'type', 'system', 'state', 'capacity', 'free', 'percent'] as const
const icons = { create: <Add20Regular />, extend: <ArrowExpand20Regular />, format: <Eraser20Regular />, delete: <Delete20Regular /> } as const
const IMAGE_MB = 6420
// The reserved partition has no volume, so Windows never shows it.
const shownRegions = (regions: readonly StorageRegion[]) => visibleRegions(regions).filter(item => item.kind !== 'partition' || item.partitionKind !== 'msr')

export function DisksTool() {
  const { t, i18n } = useTranslation('recovery')
  const storage = useSystemStore(state => state.setupStorage)
  const region = useSystemStore(state => state.preferences.regionalFormat)
  const { files, downloads, mounted } = useRecoveryStore()
  const { write, open, close } = useRecoveryStore.getState()
  const [chosen, setChosen] = useState<{ disk: string; region: string } | null>(null)
  const [asking, setAsking] = useState<Action | null>(null)
  const [details, setDetails] = useState(false)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [size, setSize] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const { job, run } = useJob()
  if (storage.status !== 'ready') return null
  const { topology } = storage
  const letters = lettersOf(topology)
  const windows = storage.confirmedDestination?.target.partitionId
  const disk = topology.disks.find(item => item.id === chosen?.disk)
  const regions = disk ? shownRegions(disk.regions) : []
  const at = regions.findIndex(item => item.id === chosen?.region)
  const selected = regions[at]
  const next = regions[at + 1]
  const primary = selected?.kind === 'partition' && selected.partitionKind === 'primary'
  const allowed: Record<Action, boolean> = {
    create: selected?.kind === 'unallocated', extend: primary && next?.kind === 'unallocated', format: primary, delete: primary,
  }
  const guarded = selected?.kind === 'partition' && !primary
  const room = Math.floor(sectorsToMiB(selected?.kind === 'unallocated' ? selected.sectorCount : next?.kind === 'unallocated' ? next.sectorCount : 0))
  const capacity = (sectors: number) => formatStorageCapacity(sectors, region)
  const megabytes = (value: number) => formatSize(value, i18n.resolvedLanguage ?? 'en')

  function describe(item: StorageRegion, number: number, position: number) {
    if (item.kind !== 'partition') return { name: '', state: t('disks.states.free'), system: '', free: item.sectorCount, letter: undefined }
    const letter = letters.get(item.id)
    const own = item.id === windows
    // A system that is installed takes its room, and so do its own partitions.
    const used = own ? Math.min(.62, 34 * 1024 / sectorsToMiB(item.sectorCount)) : item.partitionKind === 'recovery' ? .71 : item.partitionKind === 'efi' ? .13 : item.sectorCount ? item.usedSectors / item.sectorCount : 0
    return { letter, free: Math.floor(item.sectorCount * (1 - used)), system: item.fileSystem === 'none' ? '' : item.fileSystem.toUpperCase(),
      name: own ? `Windows Core OS${letter ? ` (${letter}:)` : ''}` : letter ? `(${letter}:)` : t('disks.partition', { disk: number, number: position }),
      state: t(`disks.states.${own ? 'windows' : item.partitionKind}`) }
  }
  function choose(diskId: string, regionId: string) { setChosen({ disk: diskId, region: regionId }); setMessage(null) }
  function ask(action: Action) { setSize(room); setMessage(null); setAsking(action) }
  function accept() {
    if (!chosen || !asking) return
    const base = { diskId: chosen.disk, regionId: chosen.region }
    const operation: StorageOperation = asking === 'create' || asking === 'extend' ? { ...base, type: asking, sizeMiB: size } : { ...base, type: asking }
    setAsking(null)
    run([2], () => {
      const result = useSystemStore.getState().operateRecoveryStorage(operation)
      if (result.success) setChosen({ disk: chosen.disk, region: result.selectedRegionId })
      setMessage(t(result.success ? `disks.done.${operation.type}` : 'disks.failed'))
      write(result.success ? 'disk' : 'diskFailed', { action: t(`disks.actions.${operation.type}`) })
    })
  }
  function refresh() { setMessage(null); run([1], () => setMessage(t('disks.refreshed'))) }
  const command = (action: Action) => ({ id: action, label: `${t(`disks.actions.${action}`)}…`, act: () => ask(action), disabled: !allowed[action] || !!job })
  const properties = { id: 'properties', label: t('devices.actions.properties'), act: () => setDetails(true), disabled: !selected }
  const actions: MenuItems = [command('create'), command('extend'), command('format'), command('delete'), null, properties]
  const context = (event: React.MouseEvent<HTMLElement>, diskId: string, regionId: string) => {
    event.preventDefault()
    choose(diskId, regionId)
    const box = event.currentTarget.closest('.rc-mmc')!.getBoundingClientRect()
    setMenu({ x: Math.max(4, Math.min(event.clientX - box.left, box.width - 270)), y: Math.max(4, Math.min(event.clientY - box.top, box.height - 220)) })
  }

  const volumes = topology.disks.flatMap(item => shownRegions(item.regions).filter(part => part.kind === 'partition').map((part, position) => {
    const facts = describe(part, item.number, position + 1)
    return { key: part.id, disk: item.id, icon: part.id === windows ? 'volume-windows' : 'class-disk', cells: [facts.name, t('disks.simple'), t('disks.basic'), facts.system, facts.state, capacity(part.sectorCount), capacity(facts.free),
      `${formatRegionalNumber(Math.round(facts.free / part.sectorCount * 100), region, { maximumFractionDigits: 0 })} %`] }
  }))
  const usbFree = driveSizes.E - usedOn('E', files, downloads)
  const facts = selected && disk ? describe(selected, disk.number, regions.filter(item => item.kind === 'partition').indexOf(selected as never) + 1) : null

  return <div className="rc-mmc">
    <MenuBar label={t('tools.disks.title')} menus={[
      { id: 'file', label: t('mmc.file'), items: [{ id: 'exit', label: t('mmc.exit'), act: () => close('disks') }] },
      { id: 'action', label: t('mmc.action'), items: [{ id: 'refresh', label: t('disks.refresh'), act: refresh, disabled: !!job }, null, ...actions] },
      { id: 'view', label: t('mmc.view'), items: [{ id: 'console', label: 'DiskPart', act: () => open('console') }] },
      { id: 'help', label: t('mmc.help'), items: [{ id: 'support', label: t('mmc.support'), act: () => open('edge', sites.support) }] },
    ]} buttons={[
      { id: 'refresh', label: t('disks.refresh'), icon: <ArrowClockwise20Regular />, act: refresh, disabled: !!job },
      { id: 'help', label: t('mmc.support'), icon: <QuestionCircle20Regular />, act: () => open('edge', sites.support) }, null,
      ...(['create', 'extend', 'format', 'delete'] as const).map(action => ({ id: action, label: t(`disks.actions.${action}`), icon: icons[action], act: () => ask(action), disabled: !allowed[action] || !!job })), null,
      { id: 'properties', label: properties.label, icon: <Info20Regular />, act: properties.act, disabled: !selected },
    ]} />
    <div className="rc-volumes"><table><thead><tr>{columns.map(id => <th key={id} scope="col">{t(`disks.columns.${id}`)}</th>)}</tr></thead><tbody>
      {volumes.map(item => <tr key={item.key} data-selected={item.key === chosen?.region} onClick={() => choose(item.disk, item.key)} onContextMenu={event => context(event, item.disk, item.key)}>
        {item.cells.map((cell, index) => <td key={columns[index]}>{!index && <img src={windowsIcon(item.icon)} alt="" />}{cell}</td>)}</tr>)}
      <tr><td><img src={windowsIcon('class-disk')} alt="" />USB Recovery (E:)</td><td>{t('disks.simple')}</td><td>{t('disks.basic')}</td><td>exFAT</td><td>{t('disks.states.primary')}</td><td>{megabytes(driveSizes.E)}</td><td>{megabytes(usbFree)}</td><td>{Math.round(usbFree / driveSizes.E * 100)} %</td></tr>
      {mounted && <tr><td><img src={windowsIcon('volume-disc')} alt="" />WCOS_THE_REBORN (H:)</td><td>{t('disks.simple')}</td><td>{t('disks.basic')}</td><td>UDF</td><td>{t('disks.states.primary')}</td><td>{megabytes(IMAGE_MB)}</td><td>0 MB</td><td>0 %</td></tr>}
    </tbody></table></div>
    <div className="rc-graph">
      {topology.disks.map(item => <section key={item.id}><header><strong><img src={windowsIcon('class-disk')} alt="" />{t('disks.disk', { number: item.number })}</strong><span>{t('disks.basic')}</span><span>{capacity(item.sectorCount)}</span><span>{t('disks.online')}</span></header>
        <div>{shownRegions(item.regions).map((part, position) => {
          const { name, state, system } = describe(part, item.number, position + 1)
          return <button key={part.id} type="button" data-kind={part.kind === 'unallocated' ? 'free' : 'primary'} aria-pressed={part.id === chosen?.region} style={{ flexGrow: Math.max(.2, part.sectorCount / item.sectorCount * 3) }} title={`${name} ${state}`.trim()}
            onClick={() => choose(item.id, part.id)} onContextMenu={event => context(event, item.id, part.id)}>
            <strong>{(part.id === windows || letters.has(part.id)) && name}</strong><span>{capacity(part.sectorCount)} {system}</span><span>{state}</span></button>
        })}</div></section>)}
      <section><header><strong><img src={windowsIcon('class-disk')} alt="" />{t('disks.disk', { number: topology.disks.length })}</strong><span>{t('disks.removable')}</span><span>{megabytes(driveSizes.E)}</span><span>{t('disks.online')}</span></header>
        <div><p data-kind="primary"><strong>USB Recovery (E:)</strong><span>{megabytes(driveSizes.E)} exFAT</span><span>{t('disks.states.primary')}</span></p></div></section>
      {mounted && <section><header><strong><img src={windowsIcon('volume-disc')} alt="" />CD-ROM 0</strong><span>DVD (H:)</span><span>{megabytes(IMAGE_MB)}</span><span>{t('disks.online')}</span></header>
        <div><p data-kind="primary"><strong>WCOS_THE_REBORN (H:)</strong><span>{megabytes(IMAGE_MB)} UDF</span><span>{t('disks.states.primary')}</span></p></div></section>}
    </div>
    <div className="rc-legend"><span data-kind="free">{t('disks.states.free')}</span><span data-kind="primary">{t('disks.primary')}</span></div>
    <footer className="rc-mmc-status" role="status">{job ? t('disks.working') : message ?? (guarded && t('disks.protected'))}{job && <progress />}</footer>
    {menu && <Menu items={actions} label={t('mmc.action')} style={{ left: menu.x, top: menu.y }} onClose={() => setMenu(null)} />}
    {details && facts && selected && <div className="rc-modal" data-inside onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setDetails(false) } }}>
      <section className="rc-dialog rc-properties" role="dialog" aria-modal="true" aria-label={t('devices.actions.properties')}><h2><img src={windowsIcon(selected.id === windows ? 'volume-windows' : 'class-disk')} alt="" />{facts.name || facts.state}</h2>
        <dl className="rc-facts"><dt>{t('disks.columns.state')}</dt><dd>{facts.state}</dd>{facts.system && <><dt>{t('disks.columns.system')}</dt><dd>{facts.system}</dd></>}
          <dt>{t('disks.columns.capacity')}</dt><dd>{capacity(selected.sectorCount)}</dd><dt>{t('disks.columns.free')}</dt><dd>{capacity(facts.free)}</dd></dl>
        {selected.kind === 'partition' && <progress value={1 - facts.free / selected.sectorCount} aria-label={t('disks.columns.free')} />}
        <footer><button type="button" data-primary autoFocus onClick={() => setDetails(false)}>{t('close')}</button></footer></section></div>}
    {asking && <Confirm title={t(`disks.actions.${asking}`)} danger={asking === 'format' || asking === 'delete'} accept={t(`disks.actions.${asking}`)} cancel={t('cancel')} onAccept={accept} onCancel={() => setAsking(null)}
      body={t(selected?.id === windows && (asking === 'format' || asking === 'delete') ? 'disks.eraseWindows' : `disks.ask.${asking}`)}>
      {(asking === 'create' || asking === 'extend') && <label className="rc-field">{t('disks.size')}<input type="number" min={1} max={room} value={size} onChange={event => setSize(Math.max(1, Math.min(room, Math.floor(Number(event.target.value)) || 1)))} /></label>}</Confirm>}
  </div>
}
