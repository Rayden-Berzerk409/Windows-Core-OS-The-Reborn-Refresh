import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckmarkCircle24Regular, Color24Regular, DoorArrowLeft24Regular, Info24Regular, WindowMultipleSwap20Regular, Wrench24Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { ExperiencesPage } from '../../mshell/ExperiencesPage'
import { EndingPage } from '../../ending/EndingPage'
import { RecoveryPage } from '../../recovery/RecoveryPage'
import { Card } from '../../shell/apps/SettingsCard'
import { systemInfo } from '../../shell/core/system-info'
import { Switch } from '../../shell/desktop/controls'
import { arubaWallpaper, wallpaperIds } from '../core/aruba.assets'
import { useArubaStore, type ArubaWindow } from '../core/aruba.store'
import { Frame } from '../desktop/Frame'

const pages = { session: CheckmarkCircle24Regular, appearance: Color24Regular, experiences: WindowMultipleSwap20Regular, recovery: Wrench24Regular, about: Info24Regular, ending: DoorArrowLeft24Regular } as const
type Page = keyof typeof pages
const accents = ['#0078D4', '#038387', '#7A43B6', '#C4314B', '#CA5010', '#107C10']

export function ArubaSettings({ request }: { request: ArubaWindow['request'] }) {
  const { t } = useTranslation(['aruba', 'desktop'])
  const [page, setPage] = useState<Page>(request?.value === 'experiences' ? 'experiences' : 'session')
  const [handled, setHandled] = useState(request?.id)
  if (request && request.id !== handled) { setHandled(request.id); if (request.value === 'experiences') setPage('experiences') }
  const theme = useArubaStore(state => state.theme)
  const wallpaper = useArubaStore(state => state.wallpaper)
  const autoEnd = useArubaStore(state => state.autoEnd)
  const { update } = useArubaStore.getState()
  const { preferences, deviceName, userAccount } = useSystemStore()
  const { setPreference } = useSystemStore.getState()

  return <Frame app="settings">
    <div className="aruba-settings">
      <nav>{(Object.keys(pages) as Page[]).map(id => {
        const Icon = pages[id]
        return <button key={id} type="button" data-selected={page === id} onClick={() => setPage(id)}><Icon />{id === 'experiences' ? t('desktop:mshell.title') : id === 'recovery' || id === 'ending' ? t(`desktop:settings.pages.${id}`) : t(`settings.${id}`)}</button>
      })}</nav>
      <section key={page}>
        <h1>{page === 'experiences' || page === 'recovery' || page === 'ending' ? t(`desktop:settings.pages.${page}`) : t(`settings.${page}`)}</h1>
        {page === 'session' && <>
          <Card title={t('settings.autoEnd')} body={t('settings.autoEndBody')}>
            <select value={autoEnd} aria-label={t('settings.autoEnd')} onChange={event => update({ autoEnd: Number(event.target.value) })}>
              {[5, 15, 30, 60].map(value => <option key={value} value={value}>{t('settings.minutes', { count: value })}</option>)}
              <option value={0}>{t('settings.never')}</option>
            </select></Card>
          <Card title={t('settings.deleted')} body={t('settings.deletedBody')} />
          <Card title={t('settings.kept')} body={t('settings.keptBody')} />
          <Card title={t('end.action')} body={t('settings.endBody')} onClick={() => update({ ending: 10 })} />
        </>}
        {page === 'appearance' && <>
          <h2>{t('settings.wallpaper')}</h2>
          <div className="aruba-wallpapers">{wallpaperIds.map(id => <button key={id} type="button" aria-pressed={wallpaper === id} onClick={() => update({ wallpaper: id })}>
            <img src={arubaWallpaper(id, '-thumbnail')} alt="" />{t(`settings.wallpapers.${id}`)}</button>)}</div>
          <Card title={t('panel.dark')} body={t('settings.darkBody')}><Switch label={t('panel.dark')} checked={theme === 'dark'} onChange={on => update({ theme: on ? 'dark' : 'light' })} /></Card>
          <Card title={t('desktop:settings.accent')}><span className="aruba-accents">{accents.map((color, index) => <button key={color} type="button" style={{ background: color }}
            aria-label={`${t('desktop:settings.accent')} ${index + 1}`} aria-pressed={preferences.accentColor.toUpperCase() === color} onClick={() => setPreference('accentColor', color)} />)}</span></Card>
          <Card title={t('desktop:settings.transparency')} body={t('desktop:settings.transparencyBody')}><Switch label={t('desktop:settings.transparency')} checked={preferences.transparency} onChange={on => setPreference('transparency', on)} /></Card>
          <Card title={t('desktop:settings.motion')}><Switch label={t('desktop:settings.motion')} checked={preferences.motion !== 'reduced'} onChange={on => setPreference('motion', on ? 'full' : 'reduced')} /></Card>
        </>}
        {page === 'experiences' && <ExperiencesPage />}
        {page === 'recovery' && <RecoveryPage />}
        {page === 'ending' && <EndingPage />}
        {page === 'about' && <>
          <Card title={t('settings.room')} body={deviceName} />
          <Card title={t('desktop:settings.edition')} body={`${systemInfo.product} · Aruba`} />
          <Card title={t('settings.build')} body={systemInfo.build} />
          <Card title={t('settings.account')} body={userAccount?.displayName} />
          <p>{t('desktop:winver.about')}</p><p>{t('desktop:winver.trademark')}</p>
        </>}
      </section>
    </div>
  </Frame>
}
