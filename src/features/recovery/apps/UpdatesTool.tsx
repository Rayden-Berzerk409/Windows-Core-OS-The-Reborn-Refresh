import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BoxArrowUp24Regular, CheckmarkCircle20Filled, CheckmarkCircle32Filled, Warning32Filled } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { sites } from '../core/catalog'
import { formatSize, useJob } from '../core/recovery.hooks'
import { useRecoveryStore, type RecoveryFile } from '../core/recovery.store'
import { Result, Steps } from '../env/parts'

export function UpdatesTool() {
  const { t, i18n } = useTranslation('recovery')
  const { files, installed, version } = useRecoveryStore()
  const { open, install } = useRecoveryStore.getState()
  const system = useSystemStore(state => state.installedShellSession !== null)
  const { job, run } = useJob()
  const [current, setCurrent] = useState<RecoveryFile | null>(null)
  const [done, setDone] = useState<'applied' | 'nowhere' | null>(null)
  const available = files.filter(file => ['msu', 'cab', 'driver'].includes(file.kind))

  function apply(file: RecoveryFile) {
    setCurrent(file); setDone(null)
    // Only the package of the recovery partition works without Windows.
    if (!system && !file.name.includes('recovery')) { setDone('nowhere'); return }
    run([2, 4, 2], () => { install(file); setDone('applied') })
  }

  return <div className="rc-page">
    <p>{t('updates.intro')}</p>
    {job && current ? <><h3>{current.name}</h3><Steps labels={['read', 'apply', 'check'].map(id => t(`updates.steps.${id}`))} job={job} /></> : <>
      {done && <Result kind={done === 'applied' ? 'good' : 'bad'} icon={done === 'applied' ? <CheckmarkCircle32Filled /> : <Warning32Filled />} title={t(`updates.${done}`)}>
        <p>{t(done === 'nowhere' ? 'empty.body' : current?.name.includes('recovery') ? 'updates.recoveryBody' : 'updates.appliedBody', { version })}</p></Result>}
      {available.length ? <ul className="rc-catalog">{available.map(file => <li key={file.id}><BoxArrowUp24Regular />
        <span><strong>{file.name}</strong><small>{file.drive}: · {formatSize(file.megabytes, i18n.resolvedLanguage ?? 'en')} · {t(`updates.kinds.${file.kind}`)}</small></span>
        {installed.includes(file.name) ? <b className="rc-done"><CheckmarkCircle20Filled />{t('updates.installed')}</b> : <button type="button" data-primary onClick={() => apply(file)}>{t('updates.install')}</button>}</li>)}</ul>
        : <div className="rc-loader-empty"><p>{t('updates.none')}</p></div>}
      <footer><button type="button" onClick={() => open('edge', sites.catalog)}>{t('updates.catalog')}</button></footer></>}
  </div>
}
