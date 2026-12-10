import { useSystemStore } from '../../core/state/system.store'
import { oemCatalog } from '../../core/boot/oem.catalog'
import { oemProfileIds } from '../../core/boot/boot.types'
import type { BootSession, OEMProfileId } from '../../core/boot/boot.types'
import type { StorageProfileId } from '../../core/storage'
import { useState } from 'react'
import { useBootLifecycle } from './useBootLifecycle'
const profiles = ['legacy-120', 'modern-512', 'performance-dual', 'workstation-multi'] as const satisfies readonly StorageProfileId[]
export function ExperienceConfigurationPreview() {
  const preferences = useSystemStore(s => s.preferences)
  const setPreference = useSystemStore(s => s.setPreference)
  const start = useSystemStore(s => s.startInstallationBoot)
  const [storage, setStorage] = useState<StorageProfileId>('legacy-120')
  return <main style={{ padding: 32, maxWidth: 560, margin: 'auto', display: 'grid', gap: 16 }}>
    <h1>WCOS — Boot Foundation</h1>
    <p>Temporary development controls</p>
    <label>OEM <select value={preferences.oemProfile} onChange={e => setPreference('oemProfile', e.target.value as OEMProfileId)}>
      {oemProfileIds.map(id => <option key={id} value={id}>{oemCatalog[id]}</option>)}
    </select></label>
    <label>Mode <select value={preferences.experienceMode} onChange={e => setPreference('experienceMode', e.target.value as 'authentic' | 'express')}>
      <option value="authentic">Authentic</option><option value="express">Express</option>
    </select></label>
    <label>Storage <select value={storage} onChange={e => setStorage(e.target.value as StorageProfileId)}>
      {profiles.map(id => <option key={id}>{id}</option>)}
    </select></label>
    <button onClick={() => start(storage)}>Power on</button>
  </main>
}
export function BootFoundationPreview({ session }: { session: BootSession }) {
  const progress = useBootLifecycle(session)
  return <main style={{ position: 'fixed', inset: 0, background: '#000', color: '#fff', display: 'grid', placeContent: 'center', textAlign: 'center' }}>
    <p>{oemCatalog[session.oem]}</p>
    <p role="status">{session.context === 'installation-media' ? progress.stage : 'Installed system — pending implementation'}</p>
    <button onClick={() => useSystemStore.getState().resetSystem()}>Reset virtual session</button>
  </main>
}
