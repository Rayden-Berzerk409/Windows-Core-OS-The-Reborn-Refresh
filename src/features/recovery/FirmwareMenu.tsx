import { Fragment, useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowExit20Regular, CloudArrowDown24Regular, HardDrive24Regular, List24Regular, Settings24Regular, UsbStick24Regular, Wrench24Regular,
} from '@fluentui/react-icons'

import { mshellNames } from '../../core/mshell/mshell.policy'
import { oemCatalog } from '../../core/boot/oem.catalog'
import { keyLabel, oemKeys } from '../../core/boot/oem.keys'
import { createStorageTopology } from '../../core/storage'
import { useSystemStore } from '../../core/state/system.store'
import { BootBranding } from '../boot/components/BootBranding'
import { formatStorageCapacity } from '../setup/data/setup.storage-formatters'
import { storageMediumResourceKeys } from '../setup/data/setup.storage-resources'
import { useShellNetwork } from '../shell/core/shell.hooks'
import { useJob } from './core/recovery.hooks'
import { NetworkPicker } from './env/NetworkPicker'

/* The UEFI of a computer made for Windows Core OS: what to start, also the
   recovery that comes from the Internet and runs in memory. */
export function FirmwareMenu() {
  const { t } = useTranslation(['recovery', 'setup'])
  const { oemProfile, dellLogoVariant, regionalFormat } = useSystemStore(state => state.preferences)
  const view = useSystemStore(state => state.firmwareView)
  const storage = useSystemStore(state => state.setupStorage)
  const shell = useSystemStore(state => state.installedShellSession?.shell)
  const { closeFirmware, enterRecovery, startInstallationMedia } = useSystemStore.getState()
  const [cloud, setCloud] = useState(false)
  const [asking, setAsking] = useState(false)
  const { connection } = useShellNetwork()
  const { job, run, stop } = useJob()
  const keys = oemKeys[oemProfile]
  const show = (firmwareView: typeof view) => useSystemStore.setState({ firmwareView })
  const online = !!connection?.internetAvailable
  const back = useCallback(() => {
    if (cloud || asking) { stop(); setCloud(false); setAsking(false) } else closeFirmware()
  }, [asking, closeFirmware, cloud, stop])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); back(); return }
      const other = keys.setup.includes(event.key) ? 'setup' : keys.boot.includes(event.key) ? 'menu' : null
      if (other && !cloud && !asking && !event.repeat) { event.preventDefault(); useSystemStore.setState({ firmwareView: other }); return }
      if (event.key === keys.recovery && shell && !cloud && !asking) { event.preventDefault(); enterRecovery('partition'); return }
      const move = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
      if (!move) return
      event.preventDefault()
      const items = [...document.querySelectorAll<HTMLElement>('.rc-firmware button:not(:disabled)')]
      const at = items.findIndex(item => item === document.activeElement)
      items[(at + move + items.length) % items.length]?.focus()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [asking, back, cloud, enterRecovery, keys, shell])

  const disks = storage.status === 'ready' ? storage.topology.disks : createStorageTopology(storage.profileId).disks
  const key = (names: readonly string[]) => <kbd>{keyLabel(names[0])}</kbd>
  const steps = ['connect', 'download', 'verify', 'memory'] as const
  return <main className="rc-firmware">
    <div className="rc-firmware-logo"><BootBranding oem={oemProfile} dellLogoVariant={dellLogoVariant} /></div>
    <section>
      <h1>{t(cloud ? 'firmware.cloud' : view === 'setup' ? 'firmware.setup' : view === 'interrupt' ? 'firmware.interrupt' : 'firmware.title')}</h1>
      <p>{t(cloud ? 'firmware.cloudBody' : view === 'setup' ? 'firmware.setupBody' : view === 'interrupt' ? 'firmware.interruptBody' : shell ? 'firmware.body' : 'firmware.empty')}</p>
      {cloud ? <>
        {job ? <div className="rc-firmware-job" role="status">
          <strong>{t(`firmware.steps.${steps[job.step]}`)}</strong>
          <progress value={job.progress} />
          <small>{t('firmware.size', { percent: Math.round(job.progress * 100) })}</small></div>
          : <><NetworkPicker />
            <button type="button" className="rc-firmware-go" disabled={!online}
              onClick={() => run([2, 9, 3, 2], () => { enterRecovery('cloud') })}>{t('firmware.start')}</button></>}
      </> : asking ? <div className="rc-firmware-job" role="alertdialog" aria-label={t('firmware.media')}>
        <strong>{t('firmware.mediaAsk')}</strong><small>{t('firmware.mediaBody')}</small>
        <button type="button" className="rc-firmware-go" onClick={() => startInstallationMedia()}>{t('firmware.mediaGo')}</button>
      </div> : view === 'interrupt' ? <div className="rc-firmware-list">
        <button type="button" autoFocus onClick={() => show('menu')}><List24Regular /><span>{t('firmware.title')}</span>{key(keys.boot)}</button>
        <button type="button" onClick={() => show('setup')}><Settings24Regular /><span>{t('firmware.setup')}</span>{key(keys.setup)}</button>
        {shell && keys.recovery && <button type="button" onClick={() => enterRecovery('partition')}><Wrench24Regular /><span>Core Recovery WinPE</span>{key([keys.recovery])}</button>}
      </div> : view === 'setup' ? <>
        <dl className="rc-firmware-facts">
          <dt>{t('firmware.facts.computer')}</dt><dd>{oemCatalog[oemProfile]}</dd>
          <dt>{t('firmware.facts.processor')}</dt><dd>Reborn Compute x64 @ 3.20 GHz</dd>
          <dt>{t('firmware.facts.memory')}</dt><dd>16 GB</dd>
          {disks.map(disk => <Fragment key={disk.id}><dt>{t('disks.disk', { number: disk.number })}</dt>
            <dd>{t(`setup:${storageMediumResourceKeys[disk.medium]}`)} · {formatStorageCapacity(disk.sectorCount, regionalFormat)}</dd></Fragment>)}
          <dt>{t('firmware.facts.mode')}</dt><dd>UEFI</dd>
          <dt>{t('firmware.facts.secure')}</dt><dd>{t('firmware.facts.on')}</dd>
          <dt>TPM</dt><dd>2.0 · {t('firmware.facts.on')}</dd>
          <dt>{t('firmware.facts.order')}</dt><dd>{[shell && 'Windows Boot Manager', 'USB', t('firmware.cloud')].filter(Boolean).join(' → ')}</dd>
        </dl>
        <div className="rc-firmware-list"><button type="button" autoFocus onClick={() => show('menu')}><List24Regular /><span>{t('firmware.title')}</span>{key(keys.boot)}</button></div>
      </> : <div className="rc-firmware-list">
        {shell && <button type="button" autoFocus onClick={() => closeFirmware()}><HardDrive24Regular />
          <span>Windows Boot Manager<small>Windows Core OS · {mshellNames[shell]}</small></span></button>}
        {shell && <button type="button" onClick={() => enterRecovery('partition')}><Wrench24Regular />
          <span>Core Recovery WinPE<small>{t('firmware.partition')}</small></span></button>}
        <button type="button" autoFocus={!shell} onClick={() => shell ? setAsking(true) : startInstallationMedia()}><UsbStick24Regular />
          <span>USB: Windows Core OS Setup<small>{t('firmware.media')}</small></span></button>
        <button type="button" onClick={() => enterRecovery('usb')}><UsbStick24Regular />
          <span>USB: Core Recovery WinPE<small>{t('firmware.usb')}</small></span></button>
        <button type="button" onClick={() => setCloud(true)}><CloudArrowDown24Regular />
          <span>{t('firmware.cloud')}<small>{t('firmware.cloudHint', { oem: oemCatalog[oemProfile] })}</small></span></button>
      </div>}
      <button type="button" className="rc-firmware-exit" onClick={back}><ArrowExit20Regular />{t(cloud || asking ? 'back' : view === 'setup' ? 'firmware.exitSetup' : 'firmware.exit')}</button>
    </section>
    <footer>{t('firmware.help')}</footer>
  </main>
}
