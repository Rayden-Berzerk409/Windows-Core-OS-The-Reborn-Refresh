import { create } from 'zustand'

import { keep, seal, unseal } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import type { DiagnosticLevel, StartupAppId } from './kiosk.types'

/* The default sign-in of the portal of Windows 10 IoT Core. The device is
   fictional: this account protects nothing real. */
export const defaultPortalAccount = { user: 'administrator', password: 'p@ssw0rd' } as const

interface KioskSetup {
  readonly startup: StartupAppId
  readonly assigned: boolean
  readonly diagnostics: DiagnosticLevel
  readonly remote: boolean
  readonly password: string
}

const initial: KioskSetup = {
  startup: 'device', assigned: false, diagnostics: 'basic', remote: true,
  password: defaultPortalAccount.password,
}

/* Answers of the OOBE that only a dedicated device asks for. */
export const useKioskSetup = create<KioskSetup & { choose: (patch: Partial<KioskSetup>) => void }>()(set => ({
  ...initial,
  choose: patch => set(patch),
}))

/* A new installation forgets them. */
useSystemStore.subscribe((state, previous) => {
  if (state.phase !== previous.phase && state.phase === 'setup') useKioskSetup.setState(initial)
})

keep('kiosk-setup', useKioskSetup, ({ startup, assigned, diagnostics, remote, password }) =>
  ({ startup, assigned, diagnostics, remote, password }), {
  pack: saved => ({ ...saved, password: seal(saved.password ?? '') }),
  unpack: saved => ({ ...saved, password: unseal(saved.password ?? '') }),
})
