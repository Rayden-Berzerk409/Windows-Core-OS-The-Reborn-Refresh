import { useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useSystemStore } from '../../core/state/system.store'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { oemCatalog, oemWidths } from '../../core/boot/oem.catalog'
import { oemProfileIds, type OEMProfileId } from '../../core/boot/boot.types'
import type { StorageProfileId } from '../../core/storage'
import { accountPictureTypes, displayNameMaxLength, neutralName, readAccountPicture } from '../../core/account'
import defaultAccountPicture from '../../assets/oobe/default-account-picture.svg'
import { setupAssets } from '../../assets/setup.assets'
import { BootBranding } from './components/BootBranding'
import { loadLocalBootFont, isLocalBootFontReady } from './components/boot-font.service'
import './BootExperience.css'
import './ExperienceConfiguration.css'

const profiles = ['legacy-120', 'modern-512', 'performance-dual', 'workstation-multi'] as const satisfies readonly StorageProfileId[]
const themes = ['light', 'dark', 'system'] as const
const qualities = ['full', 'balanced', 'performance'] as const
const motions = ['system', 'full', 'reduced'] as const
const modes = ['authentic', 'express'] as const

export function ExperienceConfiguration() {
  const { t } = useTranslation('experience')
  const preferences = useSystemStore(s => s.preferences)
  const setPreference = useSystemStore(s => s.setPreference)
  const start = useSystemStore(s => s.startInstallationBoot)
  const { effectiveTheme } = useSystemEnvironment()
  const [storage, setStorage] = useState<StorageProfileId>('legacy-120')
  const [fontStatus, setFontStatus] = useState<'vector' | 'loaded' | 'error'>(() => isLocalBootFontReady() ? 'loaded' : 'vector')
  const [loadingFont, setLoadingFont] = useState(false)
  const pictureInput = useRef<HTMLInputElement>(null)
  const [pictureFailed, setPictureFailed] = useState(false)
  async function choosePicture(file: File) {
    try {
      setPreference('accountPicture', await readAccountPicture(file))
      setPictureFailed(false)
    } catch { setPictureFailed(true) }
  }
  function removePicture() {
    setPreference('accountPicture', null)
    setPictureFailed(false)
  }
  function restoreDefaults() {
    removePicture()
    setPreference('userName', '')
    setPreference('oemProfile', 'dynabook')
    setPreference('dellLogoVariant', 'white')
    setPreference('experienceMode', 'authentic')
    setPreference('theme', 'dark')
    setPreference('graphicsQuality', 'full')
    setPreference('motion', 'system')
    setStorage('legacy-120')
  }
  return <main className="wcos-hub" data-hub-theme={effectiveTheme}>
    <header className="wcos-hub-header"><img src={setupAssets.branding.symbolBlue} alt="" /> Windows Core OS — The Reborn: Refresh</header>
    <div className="wcos-hub-content">
      <h1>{t('title')}</h1><p>{t('subtitle')}</p>
      <div className="wcos-hub-grid">
        <div className="wcos-hub-settings">
          <section><h2>{t('hardware')}</h2>
            <label>{t('oem')}<select value={preferences.oemProfile} onChange={e => setPreference('oemProfile', e.target.value as OEMProfileId)}>{oemProfileIds.map(id => <option key={id} value={id}>{oemCatalog[id]}</option>)}</select></label>
            {preferences.oemProfile === 'dell' && <label>{t('variant')}<select value={preferences.dellLogoVariant} onChange={e => setPreference('dellLogoVariant', e.target.value === 'blue' ? 'blue' : 'white')}><option value="white">{t('white')}</option><option value="blue">{t('blue')}</option></select></label>}
            <label>{t('storage')}<select value={storage} onChange={e => setStorage(e.target.value as StorageProfileId)}>{profiles.map(id => <option key={id} value={id}>{t(`profiles.${id}`)}</option>)}</select></label>
          </section>
          <section><h2>{t('account')}</h2>
            <label>{t('name')}<input type="text" value={preferences.userName} maxLength={displayNameMaxLength} placeholder={neutralName(preferences.displayLanguage)}
              autoComplete="off" spellCheck={false} aria-describedby="wcos-hub-name-note" onChange={e => setPreference('userName', e.target.value)} /></label>
            <p id="wcos-hub-name-note" className="wcos-hub-note">{t('nameDescription', { name: neutralName(preferences.displayLanguage) })}</p>
            <div className="wcos-hub-account">
              <img src={preferences.accountPicture ?? defaultAccountPicture} alt="" />
              <div>
                <p>{t('pictureDescription')}</p>
                <div className="wcos-hub-account-actions">
                  <button type="button" onClick={() => pictureInput.current?.click()}>{t(preferences.accountPicture ? 'pictureChange' : 'pictureChoose')}</button>
                  {preferences.accountPicture && <button type="button" onClick={removePicture}>{t('pictureRemove')}</button>}
                </div>
                <input ref={pictureInput} type="file" hidden accept={accountPictureTypes} aria-label={t('pictureChoose')} onChange={e => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) void choosePicture(file)
                }} />
                {pictureFailed && <p role="alert">{t('pictureError')}</p>}
              </div>
            </div>
          </section>
          <section><h2>{t('mode')}</h2><fieldset aria-label={t('mode')}>{modes.map(mode => <label className="wcos-hub-radio" key={mode}><input type="radio" name="experience-mode" checked={preferences.experienceMode === mode} onChange={() => setPreference('experienceMode', mode)} /><span><strong>{t(`modes.${mode}`)}</strong><small>{t(`modes.${mode}Description`)}</small></span></label>)}</fieldset></section>
          <section><h2>{t('personalization')}</h2>
            <label>{t('theme')}<select value={preferences.theme} onChange={e => setPreference('theme', e.target.value as typeof themes[number])}>{themes.map(v => <option key={v} value={v}>{t(`themes.${v}`)}</option>)}</select></label>
            <label>{t('quality')}<select value={preferences.graphicsQuality} onChange={e => setPreference('graphicsQuality', e.target.value as typeof qualities[number])}>{qualities.map(v => <option key={v} value={v}>{t(`qualities.${v}`)}</option>)}</select></label>
            <label>{t('motion')}<select value={preferences.motion} onChange={e => setPreference('motion', e.target.value as typeof motions[number])}>{motions.map(v => <option key={v} value={v}>{t(`motions.${v}`)}</option>)}</select></label>
          </section>
          <details><summary>{t('advanced')}</summary><label>{t('font')}<input type="file" accept=".ttf" disabled={loadingFont} onChange={async e => {
            const file = e.target.files?.[0]
            if (!file) return
            setLoadingFont(true)
            try { await loadLocalBootFont(file); setFontStatus('loaded') }
            catch { setFontStatus('error') }
            finally { setLoadingFont(false) }
          }} /></label><p role="status">{t(`fontStatus.${loadingFont ? 'loading' : fontStatus}`)}</p></details>
        </div>
        <aside className="wcos-hub-preview"><h2>{t('preview')}</h2><div className="wcos-hub-screen" style={{ '--hub-oem-ratio': oemWidths[preferences.oemProfile] / 10.8 } as CSSProperties}><BootBranding oem={preferences.oemProfile} dellLogoVariant={preferences.dellLogoVariant} /></div><h3>{oemCatalog[preferences.oemProfile]}</h3><p>{t(`profiles.${storage}`)} · {t(`modes.${preferences.experienceMode}`)}</p><p>{t('simulated')}</p></aside>
      </div>
    </div>
    <footer className="wcos-hub-footer"><button type="button" onClick={restoreDefaults} disabled={loadingFont}>{t('restore')}</button><button type="button" disabled={loadingFont} onClick={() => useSystemStore.getState().openFirmware(storage)}>{t('bootMenu')}</button><button type="button" className="wcos-hub-primary" disabled={loadingFont} onClick={() => start(storage)}>{t('power')}</button></footer>
  </main>
}
