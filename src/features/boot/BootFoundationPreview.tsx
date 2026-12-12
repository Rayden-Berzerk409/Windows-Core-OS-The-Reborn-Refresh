import { useSystemStore } from '../../core/state/system.store'
import { oemCatalog } from '../../core/boot/oem.catalog'
import { oemProfileIds } from '../../core/boot/boot.types'
import type { OEMProfileId } from '../../core/boot/boot.types'
import type { StorageProfileId } from '../../core/storage'
import { useState } from 'react'
import { loadLocalBootFont } from './components/boot-font.service'
const profiles = ['legacy-120', 'modern-512', 'performance-dual', 'workstation-multi'] as const satisfies readonly StorageProfileId[]
export function ExperienceConfigurationPreview() {
  const preferences = useSystemStore(s => s.preferences)
  const setPreference = useSystemStore(s => s.setPreference)
  const start = useSystemStore(s => s.startInstallationBoot)
  const [storage, setStorage] = useState<StorageProfileId>('legacy-120')
  const [fontStatus, setFontStatus] = useState('Optional local font — vector fallback by default')
  const [loadingFont, setLoadingFont] = useState(false)
  return <main style={{ padding: 32, maxWidth: 560, margin: 'auto', display: 'grid', gap: 16 }}>
    <h1>WCOS — Boot Foundation</h1>
    <p>Temporary development controls</p>
    <label>OEM <select value={preferences.oemProfile} onChange={e => setPreference('oemProfile', e.target.value as OEMProfileId)}>
      {oemProfileIds.map(id => <option key={id} value={id}>{oemCatalog[id]}</option>)}
    </select></label>
    {preferences.oemProfile === 'dell' && <label>Dell logo <select value={preferences.dellLogoVariant} onChange={e => setPreference('dellLogoVariant', e.target.value === 'blue' ? 'blue' : 'white')}>
      <option value="white">Classic White</option><option value="blue">Corporate Blue</option>
    </select></label>}
    <label>Mode <select value={preferences.experienceMode} onChange={e => setPreference('experienceMode', e.target.value as 'authentic' | 'express')}>
      <option value="authentic">Authentic</option><option value="express">Express</option>
    </select></label>
    <label>Storage <select value={storage} onChange={e => setStorage(e.target.value as StorageProfileId)}>
      {profiles.map(id => <option key={id}>{id}</option>)}
    </select></label>
    <label>Local Segoe Boot (optional) <input type="file" accept=".ttf" disabled={loadingFont} onChange={async e => {
      const file = e.target.files?.[0]
      if (!file) return
      setLoadingFont(true)
      try { await loadLocalBootFont(file); setFontStatus('Local font loaded — 30 FPS') }
      catch { setFontStatus('Font could not be loaded; previous renderer retained') }
      finally { setLoadingFont(false) }
    }} /></label>
    <p role="status">{fontStatus}</p>
    <button disabled={loadingFont} onClick={() => start(storage)}>Power on</button>
  </main>
}
