import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Album24Regular, ArrowDownload20Regular, CheckmarkCircle32Filled, Desktop24Regular, DismissCircle32Filled, HardDrive24Regular, UsbStick24Regular,
} from '@fluentui/react-icons'

import { setupAssets } from '../../../assets/setup.assets'
import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { useShellNetwork } from '../../shell/core/shell.hooks'
import { images, sites } from '../core/catalog'
import { formatSize, useJob } from '../core/recovery.hooks'
import { useRecoveryStore } from '../core/recovery.store'
import { Result, Steps } from '../env/parts'

const prepare = ['verify', 'mount', 'locate', 'environment'] as const
const apply = ['image', 'files', 'shells', 'boot'] as const

/* Loads a recovery image from a USB drive without turning the drive into
   bootable media: it checks it, mounts it and runs its Setup. */
export function ReinstallTool() {
  const { t, i18n } = useTranslation('recovery')
  const locale = i18n.resolvedLanguage ?? 'en'
  const { files, downloads, mounted } = useRecoveryStore()
  const { open, download, write, setDownload } = useRecoveryStore.getState()
  const installed = useSystemStore(state => state.installedShellSession !== null)
  const { connection } = useShellNetwork()
  const online = !!connection?.internetAvailable
  const isos = files.filter(file => file.kind === 'iso')
  const [chosen, setChosen] = useState<string | null>(null)
  const [stage, setStage] = useState<'load' | 'choose' | 'applying' | 'done' | 'setup'>(mounted ? 'choose' : 'load')
  const [mode, setMode] = useState<'keep' | 'clean'>(installed ? 'keep' : 'clean')
  const [sure, setSure] = useState(false)
  // The image that belongs to another processor.
  const [rejected, setRejected] = useState<string | null>(null)
  const { job, run } = useJob()
  const image = isos.find(file => file.id === chosen) ?? isos[0]
  const wrong = !!image && rejected === image.id
  const coming = downloads.find(item => item.kind === 'iso')

  function load() {
    setRejected(null)
    const foreign = image.name.includes('ARM64')
    run([4, 2, 2, 3], () => {
      useRecoveryStore.setState({ mounted: image.name })
      write('mounted', { name: image.name })
      setStage('choose')
    }, step => {
      if (step !== 2 || !foreign) return false
      setRejected(image.id)
      write('wrongImage', { name: image.name })
      return true
    })
  }

  function begin() {
    if (mode === 'keep') {
      setStage('applying')
      run([7, 4, 4, 2], () => {
        useSystemStore.getState().repairSystem(null, 4)
        write('reinstalled')
        setStage('done')
      })
      return
    }
    setStage('setup')
    write('setup')
    // The Setup runs by itself from the virtual drive.
    run([3], () => {
      useVirtualNetworkStore.getState().resetNetwork()
      useSystemStore.getState().reinstallSystem()
    })
  }

  if (stage === 'done') return <Result kind="good" icon={<CheckmarkCircle32Filled />} title={t('reinstall.done')}
    actions={<button type="button" data-primary onClick={() => useSystemStore.getState().leaveRecovery('continue')}>{t('restartNow')}</button>}><p>{t('reinstall.doneBody')}</p></Result>
  if (stage === 'applying') return <div className="rc-page"><h3>{t('reinstall.keep')}</h3><Steps labels={apply.map(id => t(`reinstall.apply.${id}`))} job={job} /></div>
  if (stage === 'setup') return <div className="rc-page rc-autorun"><img src={setupAssets.icons.setup} alt="" /><h3>{t('reinstall.starting')}</h3><p>H:\setup.exe</p><progress /></div>
  if (stage === 'choose') return <div className="rc-page">
    <div className="rc-autorun-head"><img src={setupAssets.icons.setup} alt="" /><div><h3>{t('reinstall.mounted')}</h3><p>{mounted}</p></div></div>
    <div className="rc-modes" role="radiogroup" aria-label={t('reinstall.how')}>
      {installed && <label data-selected={mode === 'keep'}><input type="radio" name="mode" checked={mode === 'keep'} onChange={() => setMode('keep')} /><Desktop24Regular />
        <span><strong>{t('shells.level', { level: 4 })} · {t('reinstall.keep')}</strong><small>{t('reinstall.keepBody')}</small></span></label>}
      <label data-selected={mode === 'clean'}><input type="radio" name="mode" checked={mode === 'clean'} onChange={() => setMode('clean')} /><HardDrive24Regular />
        <span><strong>{t('shells.level', { level: 5 })} · {t('reinstall.clean')}</strong><small>{t('reinstall.cleanBody')}</small></span></label>
    </div>
    {mode === 'clean' && installed && <label className="rc-check"><input type="checkbox" checked={sure} onChange={event => setSure(event.target.checked)} />{t('reinstall.sure')}</label>}
    <footer>{installed && <button type="button" onClick={() => open('files')}>{t('reinstall.rescue')}</button>}
      <button type="button" data-primary data-danger={mode === 'clean' && installed} disabled={mode === 'clean' && installed && !sure} onClick={begin}>{t(mode === 'keep' ? 'reinstall.keepGo' : 'reinstall.cleanGo')}</button></footer>
  </div>

  return <div className="rc-page">
    <p>{t('reinstall.intro')}</p>
    <div className="rc-loader">
      <div><UsbStick24Regular /><span><strong>{t('drives.E')}</strong><small>{t('reinstall.usb')}</small></span></div>
      {isos.map(file => <label key={file.id} data-selected={file === image}><input type="radio" name="image" checked={file === image} disabled={!!job} onChange={() => { setChosen(file.id); setRejected(null) }} />
        <Album24Regular /><span><strong>{file.name}</strong><small>{formatSize(file.megabytes, locale)} · {t('reinstall.image')}</small></span></label>)}
      {coming && <div><ArrowDownload20Regular /><span><strong>{coming.name}</strong><progress value={coming.received / coming.megabytes} />
        <small>{t(coming.paused || !online ? 'edge.paused' : 'edge.progress', { done: formatSize(coming.received, locale), total: formatSize(coming.megabytes, locale), drive: `${coming.drive}:` })}</small></span>
        {coming.paused && <button type="button" onClick={() => setDownload(coming.id, false)}>{t('edge.resume')}</button>}</div>}
      {!isos.length && !coming && <div className="rc-loader-empty"><p>{t('reinstall.none')}</p>
        <button type="button" data-primary onClick={() => open('edge', sites.download)}>{t('reinstall.edge')}</button>
        <button type="button" disabled={!online} onClick={() => download(images[0], 'E')}>{t('reinstall.direct')}</button>
        {!online && <small>{t('reinstall.offline')}</small>}</div>}
    </div>
    {wrong ? <Result kind="bad" icon={<DismissCircle32Filled />} title={t('reinstall.wrong')}
      actions={<button type="button" data-primary onClick={() => open('edge', sites.download)}>{t('reinstall.edge')}</button>}><p>{t('reinstall.wrongBody')}</p></Result>
      : <Steps labels={prepare.map(id => t(`reinstall.steps.${id}`))} job={job} />}
    {image && !wrong && <footer><button type="button" data-primary disabled={!!job} onClick={load}>{t('reinstall.verify')}</button></footer>}
  </div>
}
