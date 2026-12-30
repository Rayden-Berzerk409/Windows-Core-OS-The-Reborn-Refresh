import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckmarkCircle32Filled, UsbStick20Regular, Warning32Filled } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { shellIcon } from '../../shell/core/shell.assets'
import { formatSize, useJob } from '../core/recovery.hooks'
import { driveSizes, usedOn, useRecoveryStore } from '../core/recovery.store'
import { Result, Steps } from '../env/parts'

const folders = [['desktop', 840], ['documents', 2360], ['downloads', 5120], ['pictures', 4280], ['music', 1910], ['videos', 7640]] as const
type Folder = typeof folders[number][0]

/* Copies the files of the owner to the USB drive before anything drastic. */
export function FilesTool() {
  const { t, i18n } = useTranslation('recovery')
  const locale = i18n.resolvedLanguage ?? 'en'
  const installed = useSystemStore(state => state.installedShellSession !== null)
  const name = useSystemStore(state => state.userAccount?.displayName)
  const { files, downloads } = useRecoveryStore()
  const { addFile, write, open } = useRecoveryStore.getState()
  const [chosen, setChosen] = useState<readonly Folder[]>(['desktop', 'documents', 'pictures'])
  const [copied, setCopied] = useState(false)
  const { job, run } = useJob()
  const others = files.filter(file => file.id !== 'rescue')
  const free = driveSizes.E - usedOn('E', others, downloads)
  const total = folders.filter(([id]) => chosen.includes(id)).reduce((sum, [, megabytes]) => sum + megabytes, 0)

  if (!installed) return <Result icon={<Warning32Filled />} kind="info" title={t('empty.title')}><p>{t('files.none')}</p></Result>
  if (job) return <div className="rc-page"><p>{t('files.copying')}</p><Steps labels={folders.filter(([id]) => chosen.includes(id)).map(([id]) => t(`files.folders.${id}`))} job={job} /></div>
  return <div className="rc-page">
    {copied ? <Result icon={<CheckmarkCircle32Filled />} kind="good" title={t('files.done')} actions={<button type="button" data-primary onClick={() => open('reinstall')}>{t('tools.reinstall.title')}</button>}>
      <p>{t('files.doneBody')}</p></Result> : <p>{t('files.intro', { name })}</p>}
    <div className="rc-folders">{folders.map(([id, megabytes]) => <label key={id} data-selected={chosen.includes(id)}>
      <input type="checkbox" checked={chosen.includes(id)} onChange={event => setChosen(event.target.checked ? [...chosen, id] : chosen.filter(item => item !== id))} />
      <img src={shellIcon(id)} alt="" /><span><strong>{t(`files.folders.${id}`)}</strong><small>{formatSize(megabytes, locale)}</small></span></label>)}</div>
    <p className="rc-target"><UsbStick20Regular />{t('drives.E')} · E:\Core Recovery · {t('drives.free', { free: formatSize(free, locale) })}</p>
    {total > free && <p role="alert">{t('files.full')}</p>}
    <footer><button type="button" data-primary disabled={!chosen.length || total > free} onClick={() => run(folders.filter(([id]) => chosen.includes(id)).map(([, megabytes]) => 1 + megabytes / 2500), () => {
      addFile({ id: 'rescue', name: 'Core Recovery', kind: 'folder', megabytes: total, drive: 'E' })
      write('rescued', { size: formatSize(total, locale) }); setCopied(true)
    })}>{t('files.copy', { size: formatSize(total, locale) })}</button></footer>
  </div>
}
