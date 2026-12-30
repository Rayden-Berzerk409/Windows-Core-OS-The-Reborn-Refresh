import type { UserAccount } from '../../core/account'
import type { BootContext, BootSession } from '../../core/boot/boot.types'
import { useVirtualNetworkStore } from '../../core/network'
import { createOOBEProvisioningPolicy } from '../../core/provisioning'
import { defaultPrivacySettings } from '../../core/account'
import { forgetKept, keep, readKept, seal, startKeeping, unseal } from '../../core/state/keep'
import { useSystemStore, type SystemStore } from '../../core/state/system.store'

/* ========================================
   WCOS Simulation Resume
   Reloading the page restarts the computer
   ======================================== */

const SYSTEM = 'system'

const pick = (state: SystemStore) => ({
  phase: state.phase, bootSession: state.bootSession, oobeResume: state.oobeResume,
  oobeProvisioningPolicy: state.oobeProvisioningPolicy, userAccount: state.userAccount,
  privacySettings: state.privacySettings, deviceName: state.deviceName,
  setupEdition: state.setupEdition, setupStorage: state.setupStorage,
  installedLicenses: state.installedLicenses, shellActivation: state.shellActivation,
  shells: state.shells, activeShell: state.activeShell, installedShellSession: state.installedShellSession,
  faults: state.faults, failedStarts: state.failedStarts, previousInstallation: state.previousInstallation,
  mshellJob: state.mshellJob, mshellNotices: state.mshellNotices, mshellBackups: state.mshellBackups,
  mshellHidden: state.mshellHidden, mshellStyle: state.mshellStyle,
})
type Saved = ReturnType<typeof pick>

function mapSecret(account: UserAccount | null | undefined, change: (text: string) => string): UserAccount | null {
  if (!account) return null
  if (account.kind === 'local') return { ...account, password: account.password && change(account.password) }
  return { ...account, pin: account.pin && change(account.pin) }
}

const session = (context: BootContext): BootSession => {
  const { experienceMode: mode, oemProfile: oem, dellLogoVariant } = useSystemStore.getState().preferences
  return { context, mode, oem, dellLogoVariant }
}

/* Setup starts again; the disks stay as they were left. */
function fromMedia(saved: Saved): Partial<SystemStore> {
  const { setupStorage, previousInstallation, installedLicenses, shellActivation } = saved
  return {
    previousInstallation, installedLicenses, shellActivation, phase: 'boot', bootSession: session('installation-media'),
    setupStorage: setupStorage.status === 'ready' ? { ...setupStorage, confirmedDestination: null } : setupStorage,
  }
}

/* Between the Setup and the first sign-in. The OOBE goes back to the last
   restart it asked for, or to its first screen. */
function fromDisk(saved: Saved, shell: NonNullable<Saved['activeShell']>): Partial<SystemStore> {
  const ready = saved.shells[shell] === 'ready'
  const inOOBE = ready && (saved.phase === 'oobe' || saved.bootSession?.context === 'oobe-restart')
  const { setupEdition, setupStorage, previousInstallation, installedLicenses, shellActivation, oobeProvisioningPolicy: policy } = saved
  const base = {
    setupEdition, setupStorage, previousInstallation, installedLicenses, shellActivation, phase: 'boot' as const,
    shells: { ...saved.shells, [shell]: ready ? 'ready' as const : 'staged' as const },
  }
  if (!inOOBE) return { ...base, bootSession: session(ready ? 'first-experience' : 'installed-system') }
  const resume = saved.oobeResume ?? { point: 'start' as const }
  return {
    ...base, bootSession: session('oobe-restart'), oobeResume: resume,
    oobeProvisioningPolicy: resume.point !== 'start' || policy.bypassNROEnabled ? policy : createOOBEProvisioningPolicy(),
    deviceName: resume.point === 'after-device-name' ? saved.deviceName : null,
    userAccount: null, privacySettings: defaultPrivacySettings,
  }
}

function resumeSystem(): void {
  const saved = readKept<Saved>(SYSTEM) as Saved | null
  if (!saved?.phase || !saved.shells || !saved.setupEdition) return

  if (saved.installedShellSession) {
    // The same start as with the power button: it ends in the lock screen.
    useSystemStore.setState({
      ...saved, userAccount: mapSecret(saved.userAccount, unseal),
      phase: 'shutdown', bootSession: null, mshellSwap: null, recoveryRequest: null, recoveryEntry: null,
    })
    useSystemStore.getState().powerShell('start')
    return
  }
  // The firmware also opens before any computer has started.
  if (saved.phase === 'experience-configuration' || (saved.phase === 'firmware' && !saved.bootSession)) return
  const shell = saved.setupEdition.installationTarget
  const installed = shell && saved.phase !== 'recovery' && ['staged', 'provisioning', 'ready'].includes(saved.shells[shell])
  useSystemStore.setState(installed ? fromDisk(saved, shell) : fromMedia(saved))
}

/* The connection lasts as long as the installation or an OOBE that restarts. */
keep('network', useVirtualNetworkStore, ({ networks, connection }) => ({ networks, connection }), {
  unpack: ({ networks = [], connection }) => {
    const { installedShellSession, oobeResume } = useSystemStore.getState()
    if (!connection || (!installedShellSession && (oobeResume?.point ?? 'start') === 'start')) return {}
    return { networks, connection, selectedNetworkId: connection.networkId, status: 'connected' as const, connectionStage: 'connected' as const }
  },
})

/* Before the first render: every store finds its data in place. */
export function startSimulation(): void {
  resumeSystem()
  startKeeping()
  // From here on, any change is saved; reading it is only done above.
  keep(SYSTEM, useSystemStore, pick, {
    pack: value => ({ ...value, userAccount: mapSecret(value.userAccount, seal) }),
  })
  useSystemStore.setState({})
}

/* The end of the simulation: a new computer, in the language of the visitor. */
export function restartSimulation(): void {
  const { preferences: { displayLanguage }, resetPreferences, setDisplayLanguage } = useSystemStore.getState()
  forgetKept()
  resetPreferences()
  setDisplayLanguage(displayLanguage)
  window.location.reload()
}
